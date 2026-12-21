"use client";

import { useState } from "react";

type Props = { planCode: "pro" | "business"; disabled?: boolean };

export function CheckoutButton({ planCode, disabled = false }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function checkout() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode }),
      });
      const result = (await response.json()) as {
        data?: { redirectUrl?: string };
        error?: { code?: string };
      };
      if (!response.ok || !result.data?.redirectUrl) {
        throw new Error(result.error?.code ?? "CHECKOUT_FAILED");
      }
      window.location.assign(result.data.redirectUrl);
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "CHECKOUT_FAILED",
      );
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        className="btn"
        type="button"
        onClick={checkout}
        disabled={disabled || loading}
      >
        {loading
          ? "Menyiapkan pembayaran…"
          : disabled
            ? "Pembayaran belum dikonfigurasi"
            : "Bayar dengan Fintar"}
      </button>
      {error ? (
        <p className="form-note" role="alert">
          Pembayaran gagal dimulai ({error}). Coba lagi atau hubungi admin.
        </p>
      ) : null}
    </div>
  );
}
