import { createHash, timingSafeEqual } from 'node:crypto';

type MidtransNotification = {
  order_id?: unknown;
  status_code?: unknown;
  gross_amount?: unknown;
  signature_key?: unknown;
};

function asText(value: unknown): string | null {
  if (typeof value === 'string' && value.length > 0) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
}

export function verifyMidtransSignature(
  notification: MidtransNotification,
  serverKey: string,
): boolean {
  const orderId = asText(notification.order_id);
  const statusCode = asText(notification.status_code);
  const grossAmount = asText(notification.gross_amount);
  const received = asText(notification.signature_key);
  if (!orderId || !statusCode || !grossAmount || !received || !/^[a-f0-9]{128}$/i.test(received)) {
    return false;
  }

  const expected = createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest();
  const actual = Buffer.from(received, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function getMidtransGrossAmount(amount: number, taxRate: number): number {
  if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 1) {
    throw new Error('MIDTRANS_AMOUNT_INVALID');
  }
  const tax = Math.round(amount * taxRate);
  const grossAmount = amount + tax;
  if (!Number.isSafeInteger(grossAmount)) throw new Error('MIDTRANS_AMOUNT_INVALID');
  return grossAmount;
}

export function getMidtransEventId(notification: Record<string, unknown>): string {
  const fields = [
    notification.order_id,
    notification.transaction_id,
    notification.transaction_status,
    notification.status_code,
    notification.fraud_status,
    notification.gross_amount,
  ];
  return createHash('sha256').update(fields.map(asText).join(':')).digest('hex');
}
