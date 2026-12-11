import { afterEach, describe, expect, it } from 'vitest';
import { getEffectivePlanPrice } from '../../src/features/billing/services/plan-pricing';

const originalTestAmount = process.env.MIDTRANS_SANDBOX_TEST_AMOUNT;

afterEach(() => {
  if (originalTestAmount === undefined) {
    delete process.env.MIDTRANS_SANDBOX_TEST_AMOUNT;
  } else {
    process.env.MIDTRANS_SANDBOX_TEST_AMOUNT = originalTestAmount;
  }
});

describe('effective plan price', () => {
  it('uses the sandbox test amount for paid plans only', () => {
    process.env.MIDTRANS_SANDBOX_TEST_AMOUNT = '1';

    expect(getEffectivePlanPrice(149_000, 'sandbox')).toBe(1);
    expect(getEffectivePlanPrice(399_000, 'sandbox')).toBe(1);
    expect(getEffectivePlanPrice(0, 'sandbox')).toBe(0);
  });

  it('keeps configured prices in production mode', () => {
    process.env.MIDTRANS_SANDBOX_TEST_AMOUNT = '1';

    expect(getEffectivePlanPrice(149_000, 'production')).toBe(149_000);
    expect(getEffectivePlanPrice(399_000, 'production')).toBe(399_000);
  });

  it('rejects invalid sandbox test amounts', () => {
    process.env.MIDTRANS_SANDBOX_TEST_AMOUNT = '0';

    expect(() => getEffectivePlanPrice(149_000, 'sandbox')).toThrow(
      'MIDTRANS_SANDBOX_TEST_AMOUNT_INVALID',
    );
  });
});
