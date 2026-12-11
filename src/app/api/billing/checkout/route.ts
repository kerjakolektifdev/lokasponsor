import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { plans } from '@/config/plans';
import { getMidtransGrossAmount } from '@/features/billing/services/midtrans-utils';
import { getMidtransEnvironment } from '@/features/billing/services/midtrans-environment';
import { getEffectivePlanPrice } from '@/features/billing/services/plan-pricing';
import { createAdminClient } from '@/lib/supabase/admin';
import { getWorkspaceContext } from '@/lib/supabase/workspace';
import { consumeRateLimit } from '@/lib/security/rate-limit';

const schema = z.object({ planCode: z.enum(['pro', 'business']) });

type SnapResponse = {
  token?: unknown;
  redirect_url?: unknown;
  status_code?: unknown;
  status_message?: unknown;
  error_messages?: unknown;
};

function sanitizeProviderText(value: unknown, redactedValues: string[]): string | undefined {
  if (typeof value !== 'string') return undefined;
  let sanitized = value;
  for (const redactedValue of redactedValues) {
    if (redactedValue) sanitized = sanitized.split(redactedValue).join('[redacted]');
  }
  return sanitized.replace(/[\r\n\t]/g, ' ').slice(0, 240);
}

function isMidtransRedirectUrl(value: string, environment: string): boolean {
  try {
    const url = new URL(value);
    const hostname = environment === 'production' ? 'app.midtrans.com' : 'app.sandbox.midtrans.com';
    return url.protocol === 'https:' && url.hostname === hostname;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 });
  if (!['owner', 'admin'].includes(ctx.role)) {
    return NextResponse.json({ error: { code: 'FORBIDDEN' } }, { status: 403 });
  }

  const rate = await consumeRateLimit(`midtrans-checkout:${ctx.organizationId}`, 10, 60);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED' } },
      { status: 429, headers: { 'Retry-After': '60' } },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 });
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    return NextResponse.json({ error: { code: 'PAYMENT_NOT_CONFIGURED' } }, { status: 503 });
  }
  const environment = getMidtransEnvironment();
  if (!environment) {
    return NextResponse.json({ error: { code: 'PAYMENT_CONFIGURATION_INVALID' } }, { status: 503 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) return NextResponse.json({ error: { code: 'APP_URL_NOT_CONFIGURED' } }, { status: 503 });
  let baseUrl: URL;
  try {
    baseUrl = new URL(appUrl);
  } catch {
    return NextResponse.json({ error: { code: 'APP_URL_INVALID' } }, { status: 503 });
  }
  if (environment === 'production' && baseUrl.protocol !== 'https:') {
    return NextResponse.json({ error: { code: 'APP_URL_MUST_USE_HTTPS' } }, { status: 503 });
  }

  const plan = plans[parsed.data.planCode];
  const taxRate = Number(process.env.TAX_RATE_PPN ?? 0.11);
  let planPrice: number;
  let grossAmount: number;
  try {
    planPrice = getEffectivePlanPrice(plan.price, environment);
    grossAmount = getMidtransGrossAmount(planPrice, taxRate);
  } catch {
    return NextResponse.json({ error: { code: 'PAYMENT_CONFIGURATION_INVALID' } }, { status: 503 });
  }
  const taxAmount = grossAmount - planPrice;
  const orderId = `LS-${Date.now()}-${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const admin = createAdminClient();
  const { data: payment, error: paymentError } = await admin
    .from('payments')
    .insert({
      organization_id: ctx.organizationId,
      provider: 'midtrans',
      midtrans_order_id: orderId,
      scalev_order_id: orderId,
      plan_code: parsed.data.planCode,
      amount: planPrice,
      tax_amount: taxAmount,
      status: 'pending',
      raw_payload: { provider: 'midtrans', environment },
    })
    .select('id')
    .single();
  if (paymentError || !payment) {
    return NextResponse.json({ error: { code: 'PAYMENT_RECORD_CREATE_FAILED' } }, { status: 503 });
  }

  const isProduction = environment === 'production';
  const endpoint = isProduction
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
  const callbackUrl = new URL('/billing', baseUrl).toString();
  const firstName = ctx.organization?.[0]?.name?.slice(0, 40) || 'LokaSponsor';
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        transaction_details: { order_id: orderId, gross_amount: grossAmount },
        item_details: [
          { id: parsed.data.planCode, name: `Paket ${plan.name}`, price: planPrice, quantity: 1 },
          ...(taxAmount > 0
            ? [{ id: 'ppn', name: `PPN (${Math.round(taxRate * 100)}%)`, price: taxAmount, quantity: 1 }]
            : []),
        ],
        customer_details: ctx.user.email ? { email: ctx.user.email, first_name: firstName } : { first_name: firstName },
        callbacks: {
          finish: `${callbackUrl}?payment=finish`,
          error: `${callbackUrl}?payment=error`,
          pending: `${callbackUrl}?payment=pending`,
        },
        expiry: { unit: 'hours', duration: 24 },
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    const { error: updateError } = await admin.from('payments').update({ status: 'failed' }).eq('id', payment.id);
    if (updateError) {
      return NextResponse.json({ error: { code: 'PAYMENT_RECORD_UPDATE_FAILED' } }, { status: 503 });
    }
    return NextResponse.json({ error: { code: 'MIDTRANS_UNAVAILABLE' } }, { status: 502 });
  }

  const responseBody: unknown = await response.json().catch(() => null);
  const result =
    responseBody && typeof responseBody === 'object' && !Array.isArray(responseBody)
      ? (responseBody as SnapResponse)
      : {};
  const hasToken = typeof result.token === 'string';
  const redirectUrlAccepted =
    typeof result.redirect_url === 'string' && isMidtransRedirectUrl(result.redirect_url, environment);
  if (!response.ok || !hasToken || !redirectUrlAccepted) {
    const redactedValues = [serverKey, ctx.user.email, orderId].filter((value): value is string => Boolean(value));
    const providerErrors = Array.isArray(result.error_messages)
      ? result.error_messages
          .slice(0, 3)
          .map((message) => sanitizeProviderText(message, redactedValues))
          .filter((message): message is string => Boolean(message))
      : [];
    console.error('Midtrans Snap checkout failed.', {
      httpStatus: response.status,
      providerStatusCode: sanitizeProviderText(result.status_code, redactedValues),
      providerStatusMessage: sanitizeProviderText(result.status_message, redactedValues),
      providerErrors,
      tokenReceived: hasToken,
      redirectUrlAccepted,
    });
    const { error: updateError } = await admin.from('payments').update({ status: 'failed' }).eq('id', payment.id);
    if (updateError) {
      return NextResponse.json({ error: { code: 'PAYMENT_RECORD_UPDATE_FAILED' } }, { status: 503 });
    }
    return NextResponse.json({ error: { code: 'MIDTRANS_CHECKOUT_FAILED' } }, { status: 502 });
  }

  return NextResponse.json({ data: { redirectUrl: result.redirect_url }, error: null }, { status: 201 });
}
