import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { plans } from "@/config/plans";
import { getFintarEnvironment } from "@/features/billing/services/fintar-environment";
import { getEffectivePlanPrice } from "@/features/billing/services/plan-pricing";
import { getWorkspaceContext } from "@/lib/supabase/workspace";
function formatPlanPrice(price: number, environment: "test" | "live" | null) {
  const effectivePrice = getEffectivePlanPrice(price, environment ?? "live");
  return effectivePrice === 0
    ? "Gratis"
    : `Rp ${effectivePrice.toLocaleString("id-ID")}`;
}
export default async function Plans() {
  const environment = getFintarEnvironment();
  const context = await getWorkspaceContext();
  const canManageBilling = Boolean(
    context && ["owner", "admin"].includes(context.role),
  );
  const checkoutEnabled =
    Boolean(process.env.FINTAR_SECRET_KEY) &&
    environment !== null &&
    canManageBilling;
  return (
    <AppShell active="Paket & Billing">
      <div className="content">
        <PageHeader
          eyebrow="PRICING"
          title="Pilih paket workspace"
          description="Paket dan limit mengikuti konfigurasi produk LokaSponsor."
        />
        <div
          className="grid"
          style={{ gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))" }}
        >
          {Object.entries(plans).map(([code, p]) => (
            <article className="card" key={code}>
              <h2>{p.name}</h2>
              <div className="statvalue">
                {formatPlanPrice(p.price, environment)}
              </div>
              <p className="sub">
                per bulan · pembayaran satu kali, tidak auto-renew
              </p>
              <ul className="plan-list">
                {Object.entries(p.limits).map(([key, value]) => (
                  <li key={key}>
                    {key}:{" "}
                    <b>
                      {value === null
                        ? "Tanpa batas"
                        : value.toLocaleString("id-ID")}
                    </b>
                  </li>
                ))}
              </ul>
              <span className="pill">{code.toUpperCase()}</span>
              {code === "pro" || code === "business" ? (
                <div className="action-row">
                  {canManageBilling ? (
                    <CheckoutButton
                      planCode={code}
                      disabled={!checkoutEnabled}
                    />
                  ) : (
                    <p className="sub">
                      Hanya owner atau admin yang dapat memulai pembayaran.
                    </p>
                  )}
                </div>
              ) : null}
            </article>
          ))}
        </div>
        {!environment ? (
          <p className="form-note">
            Pembayaran belum dikonfigurasi untuk environment ini.
          </p>
        ) : (
          <p className="form-note">
            PPN dihitung saat checkout. Paket berbayar aktif satu bulan setelah
            notifikasi pembayaran Fintar tervalidasi.
          </p>
        )}
      </div>
    </AppShell>
  );
}
