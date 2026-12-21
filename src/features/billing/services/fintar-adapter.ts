import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFintarEnvironment } from "@/features/billing/services/fintar-environment";
import {
  getFintarInvoiceNumber,
  getFintarOrderId,
  isFintarPaymentEvent,
} from "@/features/billing/services/fintar-utils";

type Json = Record<string, unknown>;

const object = (value: unknown): Json =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Json)
    : {};
const amount = (value: unknown): number | undefined => {
  if (typeof value !== "number" && typeof value !== "string") return undefined;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
};

export async function processFintarEvent(eventId: string) {
  const admin = createAdminClient();
  const { data: event, error: eventError } = await admin
    .from("webhook_events")
    .select("id,event_type,payload,status,attempts")
    .eq("provider", "fintar")
    .eq("event_id", eventId)
    .maybeSingle();

  if (eventError || !event) throw new Error("FINTAR_EVENT_NOT_FOUND");
  if (event.status === "processed" || event.status === "ignored") return;
  const { error: processingError } = await admin
    .from("webhook_events")
    .update({ status: "processing", attempts: Number(event.attempts ?? 0) + 1 })
    .eq("id", event.id);
  if (processingError) throw new Error("FINTAR_EVENT_UPDATE_FAILED");

  const payload = object(event.payload);
  const data = object(payload.data);
  const eventType =
    typeof payload.type === "string" ? payload.type : event.event_type;
  if (!eventType) throw new Error("FINTAR_EVENT_INVALID");
  if (!isFintarPaymentEvent(eventType)) {
    const { error } = await admin
      .from("webhook_events")
      .update({ status: "ignored", processed_at: new Date().toISOString() })
      .eq("id", event.id);
    if (error) throw new Error("FINTAR_EVENT_UPDATE_FAILED");
    return;
  }

  const orderId = getFintarOrderId(payload);
  const currency =
    typeof data.currency === "string" ? data.currency.toUpperCase() : undefined;
  if (!orderId) throw new Error("FINTAR_EVENT_INVALID");
  if (currency && currency !== "IDR")
    throw new Error("FINTAR_CURRENCY_UNSUPPORTED");

  const { data: payment, error: paymentError } = await admin
    .from("payments")
    .select(
      "id,organization_id,plan_code,amount,tax_amount,status,paid_at,raw_payload",
    )
    .eq("provider", "fintar")
    .eq("fintar_external_id", orderId)
    .maybeSingle();
  if (paymentError || !payment) throw new Error("FINTAR_PAYMENT_NOT_FOUND");

  const environment = getFintarEnvironment();
  if (!environment) throw new Error("FINTAR_CONFIGURATION_INVALID");
  const paymentEnvironment = object(payment.raw_payload).environment;
  if (
    typeof payload.livemode !== "boolean" ||
    payload.livemode !== (environment === "live") ||
    paymentEnvironment !== environment
  ) {
    const { error } = await admin
      .from("webhook_events")
      .update({ status: "ignored", processed_at: new Date().toISOString() })
      .eq("id", event.id);
    if (error) throw new Error("FINTAR_EVENT_UPDATE_FAILED");
    return;
  }

  const recordedAmount = amount(payment.amount);
  const recordedTax = amount(payment.tax_amount);
  const paidAmount = amount(data.amount);
  if (
    recordedAmount === undefined ||
    recordedTax === undefined ||
    paidAmount === undefined ||
    recordedAmount + recordedTax !== paidAmount
  ) {
    throw new Error("FINTAR_AMOUNT_MISMATCH");
  }

  const isPaid = eventType === "payment.paid" && data.status === "succeeded";
  const isTerminalFailure =
    (eventType === "payment.expired" && data.status === "expired") ||
    (eventType === "payment.failed" && data.status === "failed");
  if (!isPaid && !isTerminalFailure) {
    const { error } = await admin
      .from("webhook_events")
      .update({ status: "ignored", processed_at: new Date().toISOString() })
      .eq("id", event.id);
    if (error) throw new Error("FINTAR_EVENT_UPDATE_FAILED");
    return;
  }

  if (!["pro", "business"].includes(String(payment.plan_code))) {
    throw new Error("FINTAR_PLAN_INVALID");
  }
  if (payment.status === "refunded" || (payment.status === "paid" && !isPaid)) {
    const { error } = await admin
      .from("webhook_events")
      .update({ status: "ignored", processed_at: new Date().toISOString() })
      .eq("id", event.id);
    if (error) throw new Error("FINTAR_EVENT_UPDATE_FAILED");
    return;
  }

  const paidAt = isPaid
    ? ((typeof data.paid_at === "string" ? data.paid_at : null) ??
      new Date().toISOString())
    : null;
  const { error: updatePaymentError } = await admin
    .from("payments")
    .update({
      status: isPaid ? "paid" : "failed",
      paid_at: isPaid ? (payment.paid_at ?? paidAt) : null,
      raw_payload: { ...object(payment.raw_payload), last_event: payload },
    })
    .eq("id", payment.id);
  if (updatePaymentError) throw new Error("FINTAR_PAYMENT_UPDATE_FAILED");

  let shouldEmit = false;
  if (isPaid) {
    const { data: subscription, error: subscriptionError } = await admin
      .from("subscriptions")
      .select("id,status,last_payment_id,current_period_start")
      .eq("organization_id", payment.organization_id)
      .maybeSingle();
    if (subscriptionError) throw new Error("FINTAR_SUBSCRIPTION_READ_FAILED");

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
      const { error } = await admin.from("subscriptions").upsert(
        {
          organization_id: payment.organization_id,
          plan_code: payment.plan_code,
          status: "active",
          source: "fintar",
          current_period_start: start.toISOString(),
          current_period_end: end.toISOString(),
          grace_until: null,
          cancel_at_period_end: false,
          last_payment_id: payment.id,
        },
        { onConflict: "organization_id" },
      );
      if (error) throw new Error("FINTAR_SUBSCRIPTION_WRITE_FAILED");
      const { error: organizationError } = await admin
        .from("organizations")
        .update({ plan_cache: payment.plan_code })
        .eq("id", payment.organization_id);
      if (organizationError)
        throw new Error("FINTAR_ORGANIZATION_WRITE_FAILED");
      shouldEmit = true;
    }

    const { error: invoiceError } = await admin.from("invoices").upsert(
      {
        organization_id: payment.organization_id,
        payment_id: payment.id,
        number: getFintarInvoiceNumber(orderId, start),
        subtotal: recordedAmount,
        tax: recordedTax,
        total: recordedAmount + recordedTax,
        status: "paid",
      },
      { onConflict: "number" },
    );
    if (invoiceError) throw new Error("FINTAR_INVOICE_WRITE_FAILED");
  }

  if (shouldEmit) {
    const { data: control, error: controlError } = await admin
      .from("control_events")
      .select("id")
      .eq("target_type", "org")
      .eq("target_id", payment.organization_id)
      .eq("type", "subscription.changed")
      .contains("payload", { source_event_id: eventId })
      .maybeSingle();
    if (controlError) throw new Error("FINTAR_CONTROL_EVENT_READ_FAILED");
    if (!control) {
      const { error } = await admin.from("control_events").insert({
        target_type: "org",
        target_id: payment.organization_id,
        type: "subscription.changed",
        payload: {
          plan: payment.plan_code,
          source: "fintar",
          source_event_id: eventId,
        },
      });
      if (error) throw new Error("FINTAR_CONTROL_EVENT_FAILED");
    }
  }

  const { data: audit, error: auditError } = await admin
    .from("audit_logs")
    .select("id")
    .contains("meta", { event_id: eventId })
    .maybeSingle();
  if (auditError) throw new Error("FINTAR_AUDIT_READ_FAILED");
  if (!audit) {
    const { error } = await admin.from("audit_logs").insert({
      organization_id: payment.organization_id,
      actor_type: "system",
      action: isPaid ? "payment.paid" : "payment.failed",
      entity_type: "payment",
      entity_id: payment.id,
      meta: { provider: "fintar", event_id: eventId, order_id: orderId },
    });
    if (error) throw new Error("FINTAR_AUDIT_WRITE_FAILED");
  }

  const { error: eventCompleteError } = await admin
    .from("webhook_events")
    .update({
      status: "processed",
      processed_at: new Date().toISOString(),
      error: null,
    })
    .eq("id", event.id);
  if (eventCompleteError) throw new Error("FINTAR_EVENT_COMPLETE_FAILED");
}
