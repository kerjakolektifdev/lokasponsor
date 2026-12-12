import { NextResponse, NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminContext } from '@/features/admin/services/admin-context';

function maskEmail(email: string | undefined) {
  if (!email) return '—';
  const [name, domain] = email.split('@');
  if (!domain) return '—';
  const local = name ?? '';
  return `${local.slice(0, 1)}***@${domain.split('.')[0]?.slice(0, 1) ?? '*'}***.${domain.split('.').slice(1).join('.')}`;
}

type MemberRow = {
  user_id: string;
  role: string;
  organizations: { name: string; plan_cache: string } | null;
};

export async function GET(request: NextRequest) {
  const ctx = await getAdminContext('users.read');
  if (!ctx) {
    return NextResponse.json(
      { data: null, error: { code: 'NOT_FOUND', message: 'Halaman tidak ditemukan.' } },
      { status: 404 },
    );
  }

  try {
    const admin = createAdminClient();
    const q = request.nextUrl.searchParams.get('q')?.trim().toLowerCase() ?? '';
    const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') ?? 1));
    const { data: profiles, error } = await admin
      .from('profiles')
      .select('user_id,full_name,platform_role,status,last_seen_at,created_at')
      .order('created_at', { ascending: false })
      .range((page - 1) * 50, page * 50 - 1);
    if (error) throw error;

    const { data: authUsers } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const userMap = new Map<string, string | undefined>(
      (authUsers?.users ?? []).map((user: { id: string; email?: string }) => [user.id, user.email]),
    );
    const ids = (profiles ?? []).map((profile) => profile.user_id);
    const { data: memberships } = await admin
      .from('memberships')
      .select('user_id,role,organizations(name,plan_cache)')
      .in('user_id', ids);
    const { data: adminAccounts, error: adminAccountsError } = ids.length
      ? await admin.from('admin_users').select('user_id,admin_role,is_active').in('user_id', ids)
      : { data: [], error: null };
    if (adminAccountsError) throw adminAccountsError;
    const adminRoleByUser = new Map(
      (adminAccounts ?? []).filter((row) => row.is_active).map((row) => [row.user_id, row.admin_role]),
    );

    const organizationByUser = new Map<string, MemberRow>();
    for (const membership of (memberships ?? []) as unknown as MemberRow[]) {
      const current = organizationByUser.get(membership.user_id);
      if (!current || (membership.role === 'owner' && current.role !== 'owner')) {
        organizationByUser.set(membership.user_id, membership);
      }
    }

    const data = (profiles ?? [])
      .map((profile) => {
        const membership = organizationByUser.get(profile.user_id);
        return {
          user_id: profile.user_id,
          full_name: profile.full_name,
          platform_role: profile.platform_role,
          admin_role: adminRoleByUser.get(profile.user_id) ?? null,
          email: maskEmail(userMap.get(profile.user_id)),
          status: profile.status,
          last_seen_at: profile.last_seen_at,
          created_at: profile.created_at,
          organization: membership?.organizations
            ? { name: membership.organizations.name }
            : null,
          plan_code: membership?.organizations?.plan_cache ?? null,
        };
      })
      .filter(
        (profile) =>
          !q ||
          String(profile.full_name ?? '').toLowerCase().includes(q) ||
          profile.email.toLowerCase().includes(q),
      );

    await admin.from('audit_logs').insert({
      actor_id: ctx.userId,
      actor_type: 'admin',
      action: 'admin.users.list',
      meta: { count: data.length, page, search: Boolean(q) },
    });
    return NextResponse.json({ data, error: null });
  } catch {
    return NextResponse.json({
      data: null,
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Data pengguna belum tersedia.' },
    }, { status: 503 });
  }
}
