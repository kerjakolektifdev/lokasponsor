import { NextRequest, NextResponse } from "next/server";
import { processFintarEvent } from "@/features/billing/services/fintar-adapter";
import { getFintarEnvironment } from "@/features/billing/services/fintar-environment";
import {
  getFintarEventId,
  verifyFintarSignature,
} from "@/features/billing/services/fintar-utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { consumeRateLimit } from "@/lib/security/rate-limit";

export const maxDuration = 30;

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export async function POST(request: NextRequest) {
  const rate = await consumeRateLimit(
    `fintar-ingress:${request.headers.get("x-real-ip") ?? "unknown"}`,
    120,
    60,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED" } },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  const secretKey = process.env.FINTAR_SECRET_KEY;
  const webhookSecret = process.env.FINTAR_WEBHOOK_SECRET;
  if (!secretKey || !webhookSecret) {
    return NextResponse.json(
      { error: { code: "WEBHOOK_NOT_CONFIGURED" } },
      { status: 503 },
    );
  }
  if (!getFintarEnvironment(secretKey)) {
    return NextResponse.json(
      { error: { code: "PAYMENT_CONFIGURATION_INVALID" } },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("Fintar-Signature-V1");
  if (!verifyFintarSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json(
      { error: { code: "INVALID_SIGNATURE" } },
      { status: 401 },
    );
  }

  let payload: Record<string, unknown> | null;
  try {
    payload = asObject(JSON.parse(rawBody));
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON" } },
      { status: 400 },
    );
  }
  if (!payload)
    return NextResponse.json(
      { error: { code: "INVALID_EVENT" } },
      { status: 400 },
    );

  const eventType = typeof payload.type === "string" ? payload.type : undefined;
  if (!eventType) {
    return NextResponse.json(
      { error: { code: "INVALID_EVENT" } },
      { status: 400 },
    );
  }
  if (eventType === "test.ping") {
    return NextResponse.json({ data: { received: true } });
  }

  const eventId = getFintarEventId(payload);
  if (!eventId) {
    return NextResponse.json(
      { error: { code: "INVALID_EVENT" } },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { error } = await admin.from("webhook_events").insert({
    provider: "fintar",
    event_id: eventId,
    event_type: eventType,
    payload,
    status: "received",
  });
  if (error && error.code !== "23505") {
    return NextResponse.json(
      { error: { code: "EVENT_STORE_FAILED" } },
      { status: 503 },
    );
  }

  try {
    await processFintarEvent(eventId);
  } catch (processingError) {
    const message =
      processingError instanceof Error
        ? processingError.message
        : "PROCESSING_FAILED";
    const { error: eventUpdateError } = await admin
      .from("webhook_events")
      .update({ status: "failed", error: message })
      .eq("provider", "fintar")
      .eq("event_id", eventId);
    const { error: jobError } = await admin.from("jobs").upsert(
      {
        queue: "integrations",
        type: "fintar.process_event",
        payload: { eventId },
        dedupe_key: `fintar-${eventId}`,
      },
      { onConflict: "dedupe_key", ignoreDuplicates: true },
    );
    if (eventUpdateError || jobError) {
      return NextResponse.json(
        { error: { code: "EVENT_RETRY_QUEUE_FAILED" } },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: { code: "PAYMENT_PROCESSING_FAILED" } },
      { status: 503 },
    );
  }

  return NextResponse.json({
    data: { received: true, duplicate: Boolean(error) },
  });
}
