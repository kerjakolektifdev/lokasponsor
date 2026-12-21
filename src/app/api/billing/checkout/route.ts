import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { plans } from "@/config/plans";
import {
  getFintarGrossAmount,
  isFintarCheckoutUrl,
} from "@/features/billing/services/fintar-utils";
import { getFintarEnvironment } from "@/features/billing/services/fintar-environment";
import { getEffectivePlanPrice } from "@/features/billing/services/plan-pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import { getWorkspaceContext } from "@/lib/supabase/workspace";
import { consumeRateLimit } from "@/lib/security/rate-limit";

const schema = z.object({ planCode: z.enum(["pro", "business"]) });

type FintarResponse = {
  id?: unknown;
  checkout_url?: unknown;
  error?: { code?: unknown; request_id?: unknown };
};

export async function POST(request: NextRequest) {
  const ctx = await getWorkspaceContext();
  if (!ctx)
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED" } },
      { status: 401 },
    );
  if (!["owner", "admin"].includes(ctx.role)) {
    return NextResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 });
  }

  const rate = await consumeRateLimit(
    `fintar-checkout:${ctx.organizationId}`,
    10,
    60,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED" } },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    );
  }

  const secretKey = process.env.FINTAR_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: { code: "PAYMENT_NOT_CONFIGURED" } },
      { status: 503 },
    );
  }
  const environment = getFintarEnvironment(secretKey);
  if (!environment) {
    return NextResponse.json(
      { error: { code: "PAYMENT_CONFIGURATION_INVALID" } },
      { status: 503 },
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl)
    return NextResponse.json(
      { error: { code: "APP_URL_NOT_CONFIGURED" } },
      { status: 503 },
    );
  let baseUrl: URL;
  try {
    baseUrl = new URL(appUrl);
  } catch {
    return NextResponse.json(
      { error: { code: "APP_URL_INVALID" } },
      { status: 503 },
    );
  }
  if (environment === "live" && baseUrl.protocol !== "https:") {
    return NextResponse.json(
      { error: { code: "APP_URL_MUST_USE_HTTPS" } },
      { status: 503 },
    );
  }

  const plan = plans[parsed.data.planCode];
  const taxRate = Number(process.env.TAX_RATE_PPN ?? 0.11);
  let planPrice: number;
  let grossAmount: number;
  try {
    planPrice = getEffectivePlanPrice(plan.price, environment);
    grossAmount = getFintarGrossAmount(planPrice, taxRate);
  } catch {
    return NextResponse.json(
      { error: { code: "PAYMENT_CONFIGURATION_INVALID" } },
      { status: 503 },
    );
  }
  const taxAmount = grossAmount - planPrice;
  const orderId = `LS-${Date.now()}-${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const organizationName =
    ctx.organization?.[0]?.name?.trim().slice(0, 120) || "LokaSponsor";
  if (!ctx.user.email) {
    return NextResponse.json(
      { error: { code: "BILLING_CONTACT_REQUIRED" } },
      { status: 400 },
    );
  }
  const admin = createAdminClient();
  const { data: payment, error: paymentError } = await admin
    .from("payments")
    .insert({
      organization_id: ctx.organizationId,
      provider: "fintar",
      fintar_external_id: orderId,
      scalev_order_id: orderId,
      plan_code: parsed.data.planCode,
      amount: planPrice,
      tax_amount: taxAmount,
      currency: "IDR",
      status: "pending",
      raw_payload: { provider: "fintar", environment },
    })
    .select("id")
    .single();
  if (paymentError || !payment) {
    return NextResponse.json(
      { error: { code: "PAYMENT_RECORD_CREATE_FAILED" } },
      { status: 503 },
    );
  }

  const returnUrl = new URL("/billing?payment=finish", baseUrl).toString();
  let response: Response;
  try {
    response = await fetch("https://api.fintar.id/v1/transactions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Idempotency-Key": orderId,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        external_id: orderId,
        amount: grossAmount,
        description: `Paket ${plan.name}`,
        order_items: [
          { name: `Paket ${plan.name}`, price: planPrice, quantity: 1 },
          ...(taxAmount > 0
            ? [
                {
                  name: `PPN (${Math.round(taxRate * 100)}%)`,
                  price: taxAmount,
                  quantity: 1,
                },
              ]
            : []),
        ],
        customer: { name: organizationName, email: ctx.user.email },
        return_url: returnUrl,
        expires_in_minutes: 60,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    const { error: updateError } = await admin
      .from("payments")
      .update({ status: "failed" })
      .eq("id", payment.id);
    if (updateError) {
      return NextResponse.json(
        { error: { code: "PAYMENT_RECORD_UPDATE_FAILED" } },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: { code: "FINTAR_UNAVAILABLE" } },
      { status: 502 },
    );
  }

  const responseBody: unknown = await response.json().catch(() => null);
  const result =
    responseBody &&
    typeof responseBody === "object" &&
    !Array.isArray(responseBody)
      ? (responseBody as FintarResponse)
      : {};
  const paymentRequestId =
    typeof result.id === "string" && result.id.trim() ? result.id.trim() : null;
  const checkoutUrl =
    typeof result.checkout_url === "string" &&
    isFintarCheckoutUrl(result.checkout_url)
      ? result.checkout_url
      : null;
  const hasPaymentRequestId = Boolean(paymentRequestId);
  const checkoutUrlAccepted = Boolean(checkoutUrl);
  if (!response.ok || !hasPaymentRequestId || !checkoutUrlAccepted) {
    console.error("Fintar checkout failed.", {
      httpStatus: response.status,
      providerErrorCode:
        typeof result.error?.code === "string"
          ? result.error.code.slice(0, 100)
          : undefined,
      providerRequestId:
        typeof result.error?.request_id === "string"
          ? result.error.request_id.slice(0, 100)
          : undefined,
      paymentRequestIdReceived: hasPaymentRequestId,
      checkoutUrlAccepted,
    });
    const { error: updateError } = await admin
      .from("payments")
      .update({ status: "failed" })
      .eq("id", payment.id);
    if (updateError) {
      return NextResponse.json(
        { error: { code: "PAYMENT_RECORD_UPDATE_FAILED" } },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: { code: "FINTAR_CHECKOUT_FAILED" } },
      { status: 502 },
    );
  }

  const { error: updateError } = await admin
    .from("payments")
    .update({
      fintar_payment_request_id: paymentRequestId,
      raw_payload: { provider: "fintar", environment, id: result.id },
    })
    .eq("id", payment.id);
  if (updateError) {
    return NextResponse.json(
      { error: { code: "PAYMENT_RECORD_UPDATE_FAILED" } },
      { status: 503 },
    );
  }
  return NextResponse.json(
    { data: { redirectUrl: checkoutUrl }, error: null },
    { status: 201 },
  );
}
