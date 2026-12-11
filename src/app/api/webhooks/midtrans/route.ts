import { createAdminClient } from '@/lib/supabase/admin';
import { consumeRateLimit } from '@/lib/security/rate-limit';
import { processMidtransEvent } from '@/features/billing/services/midtrans-adapter';
import { getMidtransEnvironment } from '@/features/billing/services/midtrans-environment';
import { getMidtransEventId, verifyMidtransSignature } from '@/features/billing/services/midtrans-utils';
import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 30;

function asObject(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export async function POST(request: NextRequest) {
  const rate = await consumeRateLimit(
    `midtrans-ingress:${request.headers.get('x-real-ip') ?? 'unknown'}`,
    120,
    60,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED' } },
      { status: 429, headers: { 'Retry-After': '60' } },
    );
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return NextResponse.json({ error: { code: 'WEBHOOK_NOT_CONFIGURED' } }, { status: 503 });
  if (!getMidtransEnvironment()) {
    return NextResponse.json({ error: { code: 'PAYMENT_CONFIGURATION_INVALID' } }, { status: 503 });
  }

  const rawBody = await request.text();
  let payload: Record<string, unknown> | null;
  try {
    payload = asObject(JSON.parse(rawBody));
  } catch {
    return NextResponse.json({ error: { code: 'INVALID_JSON' } }, { status: 400 });
  }
  if (!payload) return NextResponse.json({ error: { code: 'INVALID_EVENT' } }, { status: 400 });
  if (!verifyMidtransSignature(payload, serverKey)) {
    return NextResponse.json({ error: { code: 'INVALID_SIGNATURE' } }, { status: 401 });
  }

  const orderId = payload.order_id;
  const eventType = payload.transaction_status;
  if (typeof orderId !== 'string' || typeof eventType !== 'string') {
    return NextResponse.json({ error: { code: 'INVALID_EVENT' } }, { status: 400 });
  }
  const eventId = getMidtransEventId(payload);
  const admin = createAdminClient();
  const { error } = await admin.from('webhook_events').insert({
    provider: 'midtrans',
    event_id: eventId,
    event_type: eventType,
    payload,
    status: 'received',
  });
  if (error && error.code !== '23505') {
    return NextResponse.json({ error: { code: 'EVENT_STORE_FAILED' } }, { status: 503 });
  }

  try {
    await processMidtransEvent(eventId);
  } catch (processingError) {
    const message = processingError instanceof Error ? processingError.message : 'PROCESSING_FAILED';
    const { error: eventUpdateError } = await admin
      .from('webhook_events')
      .update({ status: 'failed', error: message })
      .eq('provider', 'midtrans')
      .eq('event_id', eventId);
    const { error: jobError } = await admin.from('jobs').upsert(
      {
        queue: 'integrations',
        type: 'midtrans.process_event',
        payload: { eventId },
        dedupe_key: `midtrans-${eventId}`,
      },
      { onConflict: 'dedupe_key', ignoreDuplicates: true },
    );
    if (eventUpdateError || jobError) {
      return NextResponse.json({ error: { code: 'EVENT_RETRY_QUEUE_FAILED' } }, { status: 503 });
    }
    return NextResponse.json({ error: { code: 'PAYMENT_PROCESSING_FAILED' } }, { status: 503 });
  }
  return NextResponse.json({ data: { received: true, duplicate: Boolean(error) } });
}
