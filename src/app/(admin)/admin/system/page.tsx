import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { getAdminContext } from "@/features/admin/services/admin-context";
import { createAdminClient } from "@/lib/supabase/admin";
export default async function System() {
  const ctx = await getAdminContext("audit.read");
  if (!ctx) notFound();
  const admin = createAdminClient();
  const checks = await Promise.all([
    admin.from("profiles").select("user_id", { count: "exact", head: true }),
    admin.from("organizations").select("id", { count: "exact", head: true }),
    admin
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("status", "queued"),
    admin
      .from("webhook_events")
      .select("id", { count: "exact", head: true })
      .eq("status", "failed"),
  ]);
  const rows = [
    ["Database connection", checks[0].error ? "Error" : "Connected"],
    ["Organizations", String(checks[1].count ?? 0)],
    ["Queued jobs", String(checks[2].count ?? 0)],
    ["Failed inbound webhooks", String(checks[3].count ?? 0)],
    [
      "Scalev credentials",
      process.env.SCALEV_WEBHOOK_SECRET ? "Configured" : "Not configured",
    ],
    [
      "Fintar credentials",
      process.env.FINTAR_SECRET_KEY && process.env.FINTAR_WEBHOOK_SECRET
        ? "Configured"
        : "Not configured",
    ],
    [
      "Resend credentials",
      process.env.RESEND_API_KEY ? "Configured" : "Not configured",
    ],
    [
      "Redis credentials",
      process.env.UPSTASH_REDIS_REST_URL ? "Configured" : "Postgres fallback",
    ],
  ];
  return (
    <AdminShell active="System">
      <div className="content">
        <PageHeader
          eyebrow="PLATFORM HEALTH"
          title="System"
          description="Status integrasi dan pemeriksaan database yang dapat diverifikasi."
        />
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Komponen</th>
                <th>Status / nilai</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([a, b]) => (
                <tr key={a}>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="form-note">
          Status credential hanya menunjukkan keberadaan environment variable,
          bukan validitas kredensial atau kesehatan provider.
        </p>
      </div>
    </AdminShell>
  );
}
