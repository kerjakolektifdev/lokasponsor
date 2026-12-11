import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  getMidtransEventId,
  getMidtransGrossAmount,
  verifyMidtransSignature,
} from '../../src/features/billing/services/midtrans-utils';

describe('Midtrans helpers', () => {
  it('verifies signed notifications and rejects a changed transaction amount', () => {
    const serverKey = 'sandbox-server-key';
    const notification = {
      order_id: 'LS-123',
      status_code: '200',
      gross_amount: '165390.00',
      signature_key: createHash('sha512')
        .update(`LS-123200165390.00${serverKey}`)
        .digest('hex'),
    };

    expect(verifyMidtransSignature(notification, serverKey)).toBe(true);
    expect(verifyMidtransSignature({ ...notification, gross_amount: '1.00' }, serverKey)).toBe(false);
    expect(verifyMidtransSignature(notification, 'wrong-key')).toBe(false);
  });

  it('calculates the gross IDR amount and rejects invalid values', () => {
    expect(getMidtransGrossAmount(149_000, 0.11)).toBe(165_390);
    expect(() => getMidtransGrossAmount(149_000, 1.1)).toThrow('MIDTRANS_AMOUNT_INVALID');
  });

  it('creates stable, transaction-specific event IDs', () => {
    const notification = {
      order_id: 'LS-123',
      transaction_id: 'txn-1',
      transaction_status: 'settlement',
      status_code: '200',
      gross_amount: '165390.00',
    };
    expect(getMidtransEventId(notification)).toBe(getMidtransEventId(notification));
    expect(getMidtransEventId(notification)).not.toBe(
      getMidtransEventId({ ...notification, transaction_status: 'pending' }),
    );
  });
});
