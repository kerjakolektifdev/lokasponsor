export function getEffectivePlanPrice(
  price: number,
  environment: string,
): number {
  if (price === 0 || environment !== "test") return price;

  const testAmount = process.env.FINTAR_TEST_AMOUNT;
  if (testAmount === undefined || testAmount.trim() === "") return price;
  if (!/^[1-9]\d*$/.test(testAmount))
    throw new Error("FINTAR_TEST_AMOUNT_INVALID");

  const parsedAmount = Number(testAmount);
  if (!Number.isSafeInteger(parsedAmount) || parsedAmount < 10_000)
    throw new Error("FINTAR_TEST_AMOUNT_INVALID");
  return parsedAmount;
}
