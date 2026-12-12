import { NextRequest, NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { getAdminContext } from '@/features/admin/services/admin-context';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedContext } from '@/lib/supabase/auth-context';
import { getOtpSecret, getSessionHash, hashOtpCode } from '@/lib/auth/email-otp';
import { consumeRateLimit } from '@/lib/security/rate-limit';

const schema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
  reason: z.string().trim().min(8).max(1000),
});

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const origin = request.headers.get('origin');
  let originMatches = false;
  try {
    originMatches = Boolean(origin && new URL(origin).origin === request.nextUrl.origin);
  } catch {
    originMatches = false;
  }
  if (!originMatches) {
    return NextResponse.json({ error: { code: 'ORIGIN_INVALID' } }, { status: 403 });
  }
  const ctx = await getAdminContext('admins.manage');
  const auth = await getAuthenticatedContext();
  if (!ctx || !auth) return NextResponse.json({ error: { code: 'NOT_FOUND' } }, { status: 404 });
  const { id: targetId } = await params;
  if (targetId === ctx.userId) return NextResponse.json({ error: { code: 'SELF_PROMOTION_BLOCKED' } }, { status: 409 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 });
  const session = (await auth.supabase.auth.getSession()).data.session;
  const sessionHash = session?.access_token ? getSessionHash(session.access_token) : null;
  const secret = getOtpSecret();
  if (!sessionHash || !secret) return NextResponse.json({ error: { code: 'OTP_UNAVAILABLE' } }, { status: 503 });

  const verifyRate = await consumeRateLimit(`super-admin-approval-verify:${ctx.adminId}`, 10, 3600);
  if (!verifyRate.allowed) return NextResponse.json({ error: { code: 'RATE_LIMITED' } }, { status: 429 });
  const contextHash = createHash('sha256').update(`${ctx.userId}:${targetId}:${sessionHash}`).digest('hex');
  const admin = createAdminClient();
  const { data: challenge, error: challengeError } = await admin
    .from('super_admin_approval_challenges')
    .select('id,actor_id,target_user_id,session_hash,code_hash,attempts,expires_at,consumed_at')
    .eq('id', parsed.data.challengeId)
    .eq('actor_id', ctx.userId)
    .eq('target_user_id', targetId)
    .eq('session_hash', contextHash)
    .maybeSingle();
  if (challengeError || !challenge) return NextResponse.json({ error: { code: 'CHALLENGE_NOT_FOUND' } }, { status: 404 });
  if (challenge.consumed_at || new Date(challenge.expires_at).getTime() <= Date.now() || challenge.attempts >= 5) {
    return NextResponse.json({ error: { code: 'CHALLENGE_EXPIRED' } }, { status: 400 });
  }
  const expectedHash = hashOtpCode(parsed.data.code, contextHash);
  const provided = Buffer.from(challenge.code_hash, 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  const valid = provided.length === expected.length && timingSafeEqual(provided, expected);
  if (!valid) {
    const { error: attemptError } = await admin
      .from('super_admin_approval_challenges')
      .update({ attempts: challenge.attempts + 1 })
      .eq('id', challenge.id);
    if (attemptError) {
      console.error('Failed to record an invalid Super Admin OTP attempt.', { code: attemptError.code });
      return NextResponse.json({ error: { code: 'OTP_VERIFICATION_UNAVAILABLE' } }, { status: 503 });
    }
    return NextResponse.json({ error: { code: 'OTP_INVALID', attemptsRemaining: Math.max(0, 4 - challenge.attempts) } }, { status: 400 });
  }
  const { data: consumedChallenge, error: consumeError } = await admin.from('super_admin_approval_challenges')
    .update({ consumed_at: new Date().toISOString() })
    .eq('id', challenge.id)
    .is('consumed_at', null)
    .select('id')
    .maybeSingle();
  if (consumeError || !consumedChallenge) return NextResponse.json({ error: { code: 'CHALLENGE_CONSUME_FAILED' } }, { status: 503 });

  const { data: target, error: targetError } = await admin.from('profiles').select('user_id').eq('user_id', targetId).maybeSingle();
  if (targetError || !target) return NextResponse.json({ error: { code: 'USER_NOT_FOUND' } }, { status: 404 });
  const { data: existingAdmin, error: lookupError } = await admin.from('admin_users').select('id').eq('user_id', targetId).maybeSingle();
  if (lookupError) return NextResponse.json({ error: { code: 'ADMIN_LOOKUP_FAILED' } }, { status: 503 });
  const adminFields = { admin_role: 'super_admin', is_active: true, require_2fa: true };
  const { error: roleError } = existingAdmin
    ? await admin.from('admin_users').update(adminFields).eq('user_id', targetId)
    : await admin.from('admin_users').insert({ user_id: targetId, ...adminFields });
  if (roleError) {
    console.error('Failed to promote user to Super Admin.', { targetId, code: roleError.code });
    return NextResponse.json({ error: { code: 'ROLE_UPDATE_FAILED' } }, { status: 503 });
  }
  const { error: profileError } = await admin.from('profiles').update({ platform_role: 'platform_admin' }).eq('user_id', targetId);
  if (profileError) {
    console.error('Failed to update platform role after Super Admin promotion.', { targetId, code: profileError.code });
    return NextResponse.json({ error: { code: 'PROFILE_ROLE_UPDATE_FAILED' } }, { status: 503 });
  }
  const { error: auditError } = await admin.from('audit_logs').insert({
    actor_id: ctx.userId,
    actor_type: 'admin',
    action: 'admin.user.super_admin_promoted',
    entity_type: 'user',
    entity_id: targetId,
    meta: { reason: parsed.data.reason, approval_challenge_id: challenge.id },
  });
  if (auditError) {
    console.error('Failed to audit Super Admin promotion.', { targetId, code: auditError.code });
    return NextResponse.json({ error: { code: 'AUDIT_FAILED' } }, { status: 503 });
  }
  return NextResponse.json({ data: { userId: targetId, adminRole: 'super_admin' }, error: null });
}
