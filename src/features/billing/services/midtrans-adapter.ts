import 'server-only';
import { createHash } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { getMidtransEnvironment } from '@/features/billing/services/midtrans-environment';

type Json = Record<string, unknown>;

const object = (value: unknown): Json =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : {};
const text = (...values: unknown[]) =>
  values.find((value) => typeof value === 'string' && value.trim()) as string | undefined;
const amount = (value: unknown): number | undefined => {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
};

export async function processMidtransEvent(eventId: string) {
  const admin = createAdminClient();
  const { data: event, error: eventError } = await admin
    .from('webhook_events')
    .select('id,event_type,payload,status,attempts')
    .eq('provider', 'midtrans')
    .eq('event_id', eventId)
    .maybeSingle();

  if (eventError || !event) throw new Error('MIDTRANS_EVENT_NOT_FOUND');
  if (event.status === 'processed' || event.status === 'ignored') return;
  const { error: processingError } = await admin
    .from('webhook_events')
    .update({ status: 'processing', attempts: Number(event.attempts ?? 0) + 1 })
    .eq('id', event.id);
  if (processingError) throw new Error('MIDTRANS_EVENT_UPDATE_FAILED');

  const payload = object(event.payload);
  const orderId = text(payload.order_id);
  const transactionStatus = text(payload.transaction_status)?.toLowerCase();
  const fraudStatus = text(payload.fraud_status)?.toLowerCase();
  const currency = text(payload.currency)?.toUpperCase();
  if (!orderId || !transactionStatus) throw new Error('MIDTRANS_EVENT_INVALID');
  if (currency && currency !== 'IDR') throw new Error('MIDTRANS_CURRENCY_UNSUPPORTED');

  const { data: payment, error: paymentError } = await admin
    .from('payments')
    .select('id,organization_id,plan_code,amount,tax_amount,status,paid_at,raw_payload')
    .eq('provider', 'midtrans')
    .eq('midtrans_order_id', orderId)
    .maybeSingle();

  if (paymentError || !payment) throw new Error('MIDTRANS_PAYMENT_NOT_FOUND');
  const environment = getMidtransEnvironment();
  if (!environment) throw new Error('MIDTRANS_CONFIGURATION_INVALID');
  if (
    environment === 'production' &&
    object(payment.raw_payload).environment !== 'production'
  ) {
    const { error } = await admin
      .from('webhook_events')
      .update({ status: 'ignored', processed_at: new Date().toISOString() })
      .eq('id', event.id);
    if (error) throw new Error('MIDTRANS_EVENT_UPDATE_FAILED');
    return;
  }

  const recordedAmount = amount(payment.amount);
  const recordedTax = amount(payment.tax_amount);
  const grossAmount = amount(payload.gross_amount);
  if (
    recordedAmount === undefined ||
    recordedTax === undefined ||
    grossAmount === undefined ||
    recordedAmount + recordedTax !== grossAmount
  ) {
    throw new Error('MIDTRANS_AMOUNT_MISMATCH');
  }

  const isPaid =
    transactionStatus === 'settlement' ||
    (transactionStatus === 'capture' && (!fraudStatus || fraudStatus === 'accept'));
  const isRefund = transactionStatus === 'refund';
  const isTerminalFailure = ['deny', 'cancel', 'expire', 'failure'].includes(transactionStatus);
  if (!isPaid && !isRefund && !isTerminalFailure) {
    const { error } = await admin
      .from('webhook_events')
      .update({ status: 'ignored', processed_at: new Date().toISOString() })
      .eq('id', event.id);
    if (error) throw new Error('MIDTRANS_EVENT_UPDATE_FAILED');
    return;
  }

  if (!['pro', 'business'].includes(String(payment.plan_code))) {
    throw new Error('MIDTRANS_PLAN_INVALID');
  }
  if (payment.status === 'refunded' && !isRefund) {
    const { error } = await admin
      .from('webhook_events')
      .update({ status: 'ignored', processed_at: new Date().toISOString() })
      .eq('id', event.id);
    if (error) throw new Error('MIDTRANS_EVENT_UPDATE_FAILED');
    return;
  }

  const paymentStatus = isRefund ? 'refunded' : isPaid ? 'paid' : 'failed';
  const paidAt = payment.paid_at ?? (isPaid ? new Date().toISOString() : null);
  const { error: updatePaymentError } = await admin
    .from('payments')
    .update({
      status: paymentStatus,
      paid_at: paidAt,
      raw_payload: payload,
    })
    .eq('id', payment.id);
  if (updatePaymentError) throw new Error('MIDTRANS_PAYMENT_UPDATE_FAILED');

  const { data: subscription, error: subscriptionError } = await admin
    .from('subscriptions')
    .select('id,status,plan_code,last_payment_id,current_period_start')
    .eq('organization_id', payment.organization_id)
    .maybeSingle();
  if (subscriptionError) throw new Error('MIDTRANS_SUBSCRIPTION_READ_FAILED');
  let shouldEmit = false;

  if (isRefund) {
    const { error: invoiceError } = await admin
      .from('invoices')
      .update({ status: 'void' })
      .eq('payment_id', payment.id);
    if (invoiceError) throw new Error('MIDTRANS_REFUND_INVOICE_FAILED');
    if (subscription && subscription.last_payment_id === payment.id) {
      if (subscription.status !== 'canceled') {
        const { error } = await admin
          .from('subscriptions')
          .update({ status: 'canceled', plan_code: 'free', source: 'midtrans_refund' })
          .eq('id', subscription.id);
        if (error) throw new Error('MIDTRANS_REFUND_SUBSCRIPTION_FAILED');
        const { error: orgError } = await admin
          .from('organizations')
          .update({ plan_cache: 'free' })
          .eq('id', payment.organization_id);
        if (orgError) throw new Error('MIDTRANS_REFUND_ORGANIZATION_FAILED');
      }
      shouldEmit = true;
    }
  } else if (isPaid) {
    const start = new Date(paidAt ?? new Date().toISOString());
    const isSamePayment = subscription?.last_payment_id === payment.id;
    const isStale = Boolean(
      subscription?.current_period_start &&
        new Date(subscription.current_period_start).getTime() > start.getTime(),
    );
    if (isSamePayment) {
      shouldEmit = true;
    } else if (!isStale) {
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      const { error } = await admin.from('subscriptions').upsert(
        {
          organization_id: payment.organization_id,
          plan_code: payment.plan_code,
          status: 'active',
          source: 'midtrans',
          current_period_start: start.toISOString(),
          current_period_end: end.toISOString(),
          grace_until: null,
          cancel_at_period_end: false,
          last_payment_id: payment.id,
        },
        { onConflict: 'organization_id' },
      );
      if (error) throw new Error('MIDTRANS_SUBSCRIPTION_WRITE_FAILED');
      const { error: organizationError } = await admin
        .from('organizations')
        .update({ plan_cache: payment.plan_code })
        .eq('id', payment.organization_id);
      if (organizationError) throw new Error('MIDTRANS_ORGANIZATION_WRITE_FAILED');
      shouldEmit = true;
    }

    const month = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
    })
      .format(start)
      .replace('-', '');
    const invoiceNumber = `LS-${month}-${createHash('sha256')
      .update(orderId)
      .digest('hex')
      .slice(0, 8)
      .toUpperCase()}`;
    const tax = recordedTax;
    const { error: invoiceError } = await admin.from('invoices').upsert(
      {
        organization_id: payment.organization_id,
        payment_id: payment.id,
        number: invoiceNumber,
        subtotal: recordedAmount,
        tax,
        total: recordedAmount + tax,
        status: 'paid',
      },
      { onConflict: 'number' },
    );
    if (invoiceError) throw new Error('MIDTRANS_INVOICE_WRITE_FAILED');
  }

  if (shouldEmit) {
    const { data: control, error: controlError } = await admin
      .from('control_events')
      .select('id')
      .eq('target_type', 'org')
      .eq('target_id', payment.organization_id)
      .eq('type', 'subscription.changed')
      .contains('payload', { source_event_id: eventId })
      .maybeSingle();
    if (controlError) throw new Error('MIDTRANS_CONTROL_EVENT_READ_FAILED');
    if (!control) {
      const { error } = await admin.from('control_events').insert({
        target_type: 'org',
        target_id: payment.organization_id,
        type: 'subscription.changed',
        payload: {
          plan: isRefund ? 'free' : payment.plan_code,
          source: isRefund ? 'refund' : 'midtrans',
          source_event_id: eventId,
        },
      });
      if (error) throw new Error('MIDTRANS_CONTROL_EVENT_FAILED');
    }
  }

  const { data: audit, error: auditError } = await admin
    .from('audit_logs')
    .select('id')
    .contains('meta', { event_id: eventId })
    .maybeSingle();
  if (auditError) throw new Error('MIDTRANS_AUDIT_READ_FAILED');
  if (!audit) {
    const { error } = await admin.from('audit_logs').insert({
      organization_id: payment.organization_id,
      actor_type: 'system',
      action: isRefund ? 'payment.refunded' : isPaid ? 'payment.paid' : 'payment.failed',
      entity_type: 'payment',
      entity_id: payment.id,
      meta: { provider: 'midtrans', event_id: eventId, order_id: orderId },
    });
    if (error) throw new Error('MIDTRANS_AUDIT_WRITE_FAILED');
  }

  const { error: eventCompleteError } = await admin
    .from('webhook_events')
    .update({ status: 'processed', processed_at: new Date().toISOString(), error: null })
    .eq('id', event.id);
  if (eventCompleteError) throw new Error('MIDTRANS_EVENT_COMPLETE_FAILED');
}
