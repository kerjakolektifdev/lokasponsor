import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { getWorkspaceContext } from "@/lib/supabase/workspace";
export default async function BillingHistory() {
  const ctx = await getWorkspaceContext();
  const { data } = ctx
    ? await ctx.supabase
        .from("payments")
        .select(
          "id,provider,fintar_external_id,midtrans_order_id,scalev_order_id,plan_code,amount,status,paid_at,created_at",
        )
        .eq("organization_id", ctx.organizationId)
        .order("created_at", { ascending: false })
        .limit(100)
    : { data: [] };
  return (
    <AppShell active="Paket & Billing">
      <div className="content">
        <PageHeader
          eyebrow="BILLING / HISTORY"
          title="Riwayat pembayaran"
          description="Riwayat transaksi yang diterima dari provider pembayaran."
        />
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Order</th>
                <th>Paket</th>
                <th>Jumlah</th>
                <th>Status</th>
                <th>Dibayar</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((p) => (
                <tr key={p.id}>
                  <td>{p.provider}</td>
                  <td>
                    {p.fintar_external_id ??
                      p.midtrans_order_id ??
                      p.scalev_order_id}
                  </td>
                  <td>{p.plan_code}</td>
                  <td>Rp {Number(p.amount).toLocaleString("id-ID")}</td>
                  <td>{p.status}</td>
                  <td>
                    {p.paid_at
                      ? new Date(p.paid_at).toLocaleDateString("id-ID")
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.length && <p className="sub">Belum ada transaksi.</p>}
        </div>
      </div>
    </AppShell>
  );
}
