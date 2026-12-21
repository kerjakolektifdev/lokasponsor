import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { getAdminContext } from "@/features/admin/services/admin-context";
import { createAdminClient } from "@/lib/supabase/admin";
export default async function Payments() {
  const ctx = await getAdminContext("payments.read");
  if (!ctx) notFound();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payments")
    .select(
      "id,provider,fintar_external_id,midtrans_order_id,scalev_order_id,organization_id,plan_code,amount,status,paid_at,created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  return (
    <AdminShell active="Payments">
      <div className="content">
        <PageHeader
          eyebrow="BILLING OPERATIONS"
          title="Payments"
          description="Transaksi pembayaran dari provider yang tersimpan di platform."
        />
        <div className="card">
          {error ? (
            <p className="sub">Data pembayaran tidak tersedia.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Order</th>
                  <th>Organisasi</th>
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
                    <td>{p.organization_id.slice(0, 8)}…</td>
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
          )}
        </div>
      </div>
    </AdminShell>
  );
}
