import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { DevelopmentLogManager } from '@/components/admin/DevelopmentLogManager';
import { PageHeader } from '@/components/layout/PageHeader';
import { getAdminContext } from '@/features/admin/services/admin-context';
import { createAdminClient } from '@/lib/supabase/admin';

export default async function DevelopmentLogsPage() {
  const context = await getAdminContext('audit.read');
  if (!context) notFound();

  const admin = createAdminClient();
  const [developmentLogs, securityEvents] = await Promise.all([
    admin
      .from('development_logs')
      .select(
        'id,log_type,source,version,category,title,summary,details,commit_sha,commit_url,author,changed_files,committed_at,created_at',
      )
      .order('created_at', { ascending: false })
      .limit(200),
    admin
      .from('security_events')
      .select('id,event_type,severity,user_id,ip_hash,device_hash,subject_hash,details,created_at')
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  return (
    <AdminShell active="Dev Log">
      <div className="content">
        <PageHeader
          eyebrow="PLATFORM HISTORY"
          title="Development & security logs"
          description="Riwayat perubahan aplikasi dan aktivitas login sensitif, hanya untuk platform admin."
        />
        <DevelopmentLogManager
          initialLogs={developmentLogs.data ?? []}
          initialSecurityEvents={securityEvents.data ?? []}
          canWrite={context.role === 'super_admin'}
          loadError={developmentLogs.error?.message ?? securityEvents.error?.message ?? null}
        />
      </div>
    </AdminShell>
  );
}
