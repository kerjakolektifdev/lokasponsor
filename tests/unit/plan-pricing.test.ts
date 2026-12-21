import { afterEach, describe, expect, it } from 'vitest';
import { getEffectivePlanPrice } from '../../src/features/billing/services/plan-pricing';

const originalTestAmount = process.env.FINTAR_TEST_AMOUNT;

afterEach(() => {
  if (originalTestAmount === undefined) {
    delete process.env.FINTAR_TEST_AMOUNT;
  } else {
    process.env.FINTAR_TEST_AMOUNT = originalTestAmount;
  }
});

describe('effective plan price', () => {
  it('uses the test amount for paid plans only', () => {
    process.env.FINTAR_TEST_AMOUNT = '10000';

    expect(getEffectivePlanPrice(149_000, 'test')).toBe(10_000);
    expect(getEffectivePlanPrice(399_000, 'test')).toBe(10_000);
    expect(getEffectivePlanPrice(0, 'test')).toBe(0);
  });

  it('keeps configured prices in live mode', () => {
    process.env.FINTAR_TEST_AMOUNT = '10000';

    expect(getEffectivePlanPrice(149_000, 'live')).toBe(149_000);
    expect(getEffectivePlanPrice(399_000, 'live')).toBe(399_000);
  });

  it('rejects invalid test amounts', () => {
    process.env.FINTAR_TEST_AMOUNT = '9999';

    expect(() => getEffectivePlanPrice(149_000, 'test')).toThrow(
      'FINTAR_TEST_AMOUNT_INVALID',
    );
  });
});
