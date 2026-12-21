import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  getFintarEventId,
  getFintarGrossAmount,
  getFintarOrderId,
  isFintarCheckoutUrl,
  isFintarPaymentEvent,
  verifyFintarSignature,
} from "../../src/features/billing/services/fintar-utils";

describe("Fintar helpers", () => {
  it("validates timestamped signatures, including secret-rotation signatures", () => {
    const now = 1_800_000_000_000;
    const timestamp = String(now / 1000);
    const rawBody = '{"id":"evt_1"}';
    const signature = (secret: string) =>
      createHmac("sha256", secret)
        .update(`${timestamp}.${rawBody}`)
        .digest("hex");
    const header = `t=${timestamp},v1=${signature("old-secret")},v1=${signature("new-secret")}`;

    expect(verifyFintarSignature(rawBody, header, "new-secret", now)).toBe(
      true,
    );
    expect(
      verifyFintarSignature(`${rawBody} `, header, "new-secret", now),
    ).toBe(false);
    expect(verifyFintarSignature(rawBody, header, "wrong-secret", now)).toBe(
      false,
    );
    expect(
      verifyFintarSignature(rawBody, header, "new-secret", now + 301_000),
    ).toBe(false);
  });

  it("calculates the gross IDR amount and rejects invalid values", () => {
    expect(getFintarGrossAmount(149_000, 0.11)).toBe(165_390);
    expect(() => getFintarGrossAmount(149_000, 1.1)).toThrow(
      "FINTAR_AMOUNT_INVALID",
    );
    expect(() => getFintarGrossAmount(1_000_000_000, 0.01)).toThrow(
      "FINTAR_AMOUNT_INVALID",
    );
  });

  it("reads event identifiers from Fintar webhook payloads", () => {
    const event = { id: "evt_1", data: { external_id: "LS-123" } };
    expect(getFintarEventId(event)).toBe("evt_1");
    expect(getFintarOrderId(event)).toBe("LS-123");
    expect(getFintarOrderId({ data: null })).toBeUndefined();
  });

  it("only accepts Fintar-hosted checkout links", () => {
    expect(isFintarCheckoutUrl("https://app.fintar.id/p/token")).toBe(true);
    expect(isFintarCheckoutUrl("https://api.fintar.id/p/token")).toBe(true);
    expect(isFintarCheckoutUrl("https://fintar.id/p/token")).toBe(false);
    expect(
      isFintarCheckoutUrl("https://app.fintar.id.evil.test/p/token"),
    ).toBe(false);
    expect(isFintarCheckoutUrl("http://app.fintar.id/p/token")).toBe(false);
  });

  it("only processes payment state events", () => {
    expect(isFintarPaymentEvent("payment.paid")).toBe(true);
    expect(isFintarPaymentEvent("payment.expired")).toBe(true);
    expect(isFintarPaymentEvent("payment.failed")).toBe(true);
    expect(isFintarPaymentEvent("payment.updated")).toBe(false);
    expect(isFintarPaymentEvent("test.ping")).toBe(false);
  });
});
