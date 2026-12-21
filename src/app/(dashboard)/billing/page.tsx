import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { getWorkspaceContext } from "@/lib/supabase/workspace";
import { plans } from "@/config/plans";
type BillingProps = { searchParams: Promise<{ payment?: string }> };
export default async function Billing({ searchParams }: BillingProps) {
  const [{ payment }, ctx] = await Promise.all([
    searchParams,
    getWorkspaceContext(),
  ]);
  const { data: sub } = ctx
    ? await ctx.supabase
        .from("subscriptions")
        .select("plan_code,status,current_period_end,source")
        .eq("organization_id", ctx.organizationId)
        .maybeSingle()
    : { data: null };
  const code = (sub?.plan_code ?? "free") as keyof typeof plans;
  const plan = plans[code] ?? plans.free;
  const paymentMessage =
    payment === "pending"
      ? "Pembayaran menunggu konfirmasi provider. Paket akan diperbarui setelah notifikasi pembayaran tervalidasi."
      : payment === "finish"
        ? "Kembali dari checkout. Status paket mengikuti notifikasi pembayaran yang tervalidasi."
        : payment === "error"
          ? "Pembayaran belum selesai. Lo bisa coba lagi dari halaman paket."
          : null;
  return (
    <AppShell active="Paket & Billing">
      <div className="content">
        <PageHeader
          eyebrow="BILLING & USAGE"
          title="Paket dan penggunaan"
          description="Lihat paket aktif dan kapasitas workspace."
        />
        {paymentMessage && (
          <p className="form-note" role="status">
            {paymentMessage}
          </p>
        )}
        <div className="card">
          <div className="eyebrow">PAKET AKTIF</div>
          <h2>{plan.name}</h2>
          <div className="statvalue">
            {plan.price === 0
              ? "Gratis"
              : `Rp ${plan.price.toLocaleString("id-ID")} / bulan`}
          </div>
          <p className="sub">
            Status: {sub?.status ?? "active"} · Sumber:{" "}
            {sub?.source ?? "manual"}
          </p>
          {sub?.current_period_end && (
            <p className="sub">
              Periode berakhir{" "}
              {new Date(sub.current_period_end).toLocaleDateString("id-ID")}
            </p>
          )}
          <div className="action-row">
            <Link href="/billing/plans" className="btn">
              Bandingkan paket
            </Link>
            <Link href="/billing/invoices" className="btn secondary">
              Riwayat invoice
            </Link>
          </div>
        </div>
        <div className="grid stats">
          {Object.entries(plan.limits).map(([key, value]) => (
            <div className="card" key={key}>
              <span className="statlabel">{key}</span>
              <div className="statvalue">
                {value === null ? "Tanpa batas" : value.toLocaleString("id-ID")}
              </div>
            </div>
          ))}
        </div>
        <p className="form-note">
          Pembayaran adalah sekali bayar dan tidak diperpanjang otomatis;
          lakukan checkout ulang sebelum periode habis.
        </p>
      </div>
    </AppShell>
  );
}
