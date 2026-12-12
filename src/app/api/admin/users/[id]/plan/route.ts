import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminContext } from '@/features/admin/services/admin-context';
import { createAdminClient } from '@/lib/supabase/admin';

const schema = z.object({
  level: z.enum(['1', '2', '3']),
  reason: z.string().trim().min(8).max(1000),
});

const planByLevel = { '1': 'free', '2': 'pro', '3': 'business' } as const;

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getAdminContext('subscriptions.override');
  if (!ctx) return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 });
  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 });
  const admin = createAdminClient();
  const { data: membership, error: membershipError } = await admin
    .from('memberships')
    .select('organization_id')
    .eq('user_id', id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (membershipError) return NextResponse.json({ error: { code: 'LOOKUP_FAILED' } }, { status: 503 });
  if (!membership?.organization_id) return NextResponse.json({ error: { code: 'ORGANIZATION_NOT_FOUND' } }, { status: 404 });

  const planCode = planByLevel[parsed.data.level];
  const now = new Date().toISOString();
  const { error: subscriptionError } = await admin.from('subscriptions').upsert({
    organization_id: membership.organization_id,
    plan_code: planCode,
    status: 'active',
    source: 'manual',
    current_period_start: now,
    current_period_end: null,
    grace_until: null,
    cancel_at_period_end: false,
  }, { onConflict: 'organization_id' });
  if (subscriptionError) {
    console.error('Failed to update a user subscription plan.', { userId: id, code: subscriptionError.code });
    return NextResponse.json({ error: { code: 'PLAN_UPDATE_FAILED' } }, { status: 503 });
  }
  const { error: organizationError } = await admin
    .from('organizations')
    .update({ plan_cache: planCode })
    .eq('id', membership.organization_id);
  if (organizationError) {
    console.error('Failed to update cached organization plan.', { userId: id, code: organizationError.code });
    return NextResponse.json({ error: { code: 'PLAN_CACHE_UPDATE_FAILED' } }, { status: 503 });
  }
  const { error: auditError } = await admin.from('audit_logs').insert({
    actor_id: ctx.userId,
    actor_type: 'admin',
    action: 'admin.user.plan_changed',
    entity_type: 'user',
    entity_id: id,
    meta: { organization_id: membership.organization_id, plan_code: planCode, level: parsed.data.level, reason: parsed.data.reason },
  });
  if (auditError) {
    console.error('Failed to audit a manual subscription plan update.', { userId: id, code: auditError.code });
    return NextResponse.json({ error: { code: 'AUDIT_FAILED' } }, { status: 503 });
  }
  return NextResponse.json({ data: { userId: id, level: parsed.data.level, planCode }, error: null });
}
