import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function verifyFintarSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
  now = Date.now(),
): boolean {
  if (!signatureHeader || !secret) return false;
  const parts = signatureHeader.split(",").map((part) => part.trim());
  const timestampPart = parts.find((part) => part.startsWith("t="));
  const timestamp = timestampPart?.slice(2);
  if (!timestamp || !/^\d+$/.test(timestamp)) return false;
  const timestampSeconds = Number(timestamp);
  if (
    !Number.isSafeInteger(timestampSeconds) ||
    Math.abs(now / 1000 - timestampSeconds) > 300
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest();
  return parts
    .filter((part) => part.startsWith("v1="))
    .some((part) => {
      const receivedHex = part.slice(3);
      if (!/^[a-f0-9]{64}$/i.test(receivedHex)) return false;
      const received = Buffer.from(receivedHex, "hex");
      return (
        received.length === expected.length &&
        timingSafeEqual(received, expected)
      );
    });
}

export function getFintarGrossAmount(amount: number, taxRate: number): number {
  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    !Number.isFinite(taxRate) ||
    taxRate < 0 ||
    taxRate > 1
  ) {
    throw new Error("FINTAR_AMOUNT_INVALID");
  }
  const grossAmount = amount + Math.round(amount * taxRate);
  if (!Number.isSafeInteger(grossAmount) || grossAmount > 1_000_000_000)
    throw new Error("FINTAR_AMOUNT_INVALID");
  return grossAmount;
}

export function getFintarOrderId(
  event: Record<string, unknown>,
): string | undefined {
  const data = event.data;
  if (!data || typeof data !== "object" || Array.isArray(data))
    return undefined;
  const externalId = (data as Record<string, unknown>).external_id;
  return typeof externalId === "string" && externalId.trim()
    ? externalId
    : undefined;
}

export function getFintarEventId(
  event: Record<string, unknown>,
): string | undefined {
  return typeof event.id === "string" && event.id.trim() ? event.id : undefined;
}

export function isFintarPaymentEvent(eventType: string): boolean {
  return [
    "payment.paid",
    "payment.expired",
    "payment.failed",
  ].includes(eventType);
}

export function isFintarCheckoutUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      ["app.fintar.id", "api.fintar.id"].includes(url.hostname) &&
      url.pathname.startsWith("/p/")
    );
  } catch {
    return false;
  }
}

export function getFintarInvoiceNumber(orderId: string, date: Date): string {
  const month = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  })
    .format(date)
    .replace("-", "");
  const suffix = createHash("sha256")
    .update(orderId)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();
  return `LS-${month}-${suffix}`;
}
