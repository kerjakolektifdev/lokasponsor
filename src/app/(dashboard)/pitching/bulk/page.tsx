import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/layout/PageHeader';
import { BulkPitchComposer } from '@/components/pitching/BulkPitchComposer';
import { redirect } from 'next/navigation';
import { getWorkspaceContext } from '@/lib/supabase/workspace';

export default async function BulkPitchPage() {
  const context = await getWorkspaceContext();
  if (!context) redirect('/login');

  const [proposals, brands] = await Promise.all([
    context.supabase
      .from('proposals')
      .select('id,title')
      .eq('organization_id', context.organizationId)
      .is('deleted_at', null)
      .order('updated_at', { ascending: false })
      .limit(100),
    context.supabase
      .from('brands')
      .select('id,name')
      .or(`organization_id.is.null,organization_id.eq.${context.organizationId}`)
      .is('deleted_at', null)
      .order('name', { ascending: true })
      .limit(100),
  ]);

  return (
    <AppShell active="Pitching">
      <div className="content">
        <PageHeader
          eyebrow="PITCHING / MASSAL"
          title="Buat pitch massal"
          description="Buat draft pitch untuk beberapa brand sekaligus. Draft tidak mengirim email."
        />
        {proposals.error || brands.error ? (
          <p className="form-error" role="alert">
            Data proposal atau brand belum dapat dimuat. Coba kembali nanti.
          </p>
        ) : (
          <BulkPitchComposer proposals={proposals.data ?? []} brands={brands.data ?? []} />
        )}
      </div>
    </AppShell>
  );
}
