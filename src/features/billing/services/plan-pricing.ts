export function getEffectivePlanPrice(price: number, environment: string): number {
  if (price === 0 || environment !== 'sandbox') return price;

  const testAmount = process.env.MIDTRANS_SANDBOX_TEST_AMOUNT;
  if (testAmount === undefined || testAmount.trim() === '') return price;
  if (!/^[1-9]\d*$/.test(testAmount)) throw new Error('MIDTRANS_SANDBOX_TEST_AMOUNT_INVALID');

  const parsedAmount = Number(testAmount);
  if (!Number.isSafeInteger(parsedAmount)) throw new Error('MIDTRANS_SANDBOX_TEST_AMOUNT_INVALID');
  return parsedAmount;
}
