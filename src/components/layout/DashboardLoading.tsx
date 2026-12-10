import { AppShell } from '@/components/layout/AppShell';
import { AdminShell } from '@/components/admin/AdminShell';

function SkeletonBlock({ className }: { className: string }) {
  return <span aria-hidden="true" className={`dashboard-skeleton ${className}`} />;
}

function LoadingContent({ admin }: { admin: boolean }) {
  return (
    <div
      className="content dashboard-loading"
      role="status"
      aria-label={admin ? 'Memuat halaman admin' : 'Memuat halaman dashboard'}
      aria-busy="true"
    >
      <p className="dashboard-loading-message">
        {admin ? 'Menyiapkan console admin…' : 'Menyiapkan halaman…'}
      </p>
      <div className="dashboard-loading-heading" aria-hidden="true">
        <div>
          <SkeletonBlock className="dashboard-skeleton-eyebrow" />
          <SkeletonBlock className="dashboard-skeleton-title" />
          <SkeletonBlock className="dashboard-skeleton-description" />
        </div>
        <SkeletonBlock className="dashboard-skeleton-action" />
      </div>
      <div className="dashboard-loading-stats" aria-hidden="true">
        {[0, 1, 2, 3].map((item) => (
          <div className="card dashboard-loading-stat" key={item}>
            <SkeletonBlock className="dashboard-skeleton-stat-label" />
            <SkeletonBlock className="dashboard-skeleton-stat-value" />
            <SkeletonBlock className="dashboard-skeleton-stat-note" />
          </div>
        ))}
      </div>
      <div className="dashboard-loading-panels" aria-hidden="true">
        {[0, 1].map((panel) => (
          <section className="card dashboard-loading-panel" key={panel}>
            <SkeletonBlock className="dashboard-skeleton-panel-title" />
            {[0, 1, 2, 3].map((row) => (
              <div className="dashboard-loading-row" key={row}>
                <SkeletonBlock className="dashboard-skeleton-row-main" />
                <SkeletonBlock className="dashboard-skeleton-row-meta" />
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

export function DashboardLoading({ admin = false }: { admin?: boolean }) {
  const content = <LoadingContent admin={admin} />;

  return admin ? (
    <AdminShell active="">{content}</AdminShell>
  ) : (
    <AppShell active="">{content}</AppShell>
  );
}
