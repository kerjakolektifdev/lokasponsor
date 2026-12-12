import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { getAdminContext } from '@/features/admin/services/admin-context';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedContext } from '@/lib/supabase/auth-context';
import { createOtpCode, getOtpSecret, hashOtpCode, getSessionHash } from '@/lib/auth/email-otp';
import { consumeRateLimit } from '@/lib/security/rate-limit';
import { buildOtpEmail } from '@/lib/email/otp-template';

const approvalEmail = 'kerjakolektifcs@gmail.com';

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
  const admin = createAdminClient();
  const { data: target, error: targetError } = await admin
    .from('profiles')
    .select('user_id,full_name')
    .eq('user_id', targetId)
    .maybeSingle();
  if (targetError || !target) return NextResponse.json({ error: { code: 'USER_NOT_FOUND' } }, { status: 404 });
  const session = (await auth.supabase.auth.getSession()).data.session;
  const sessionHash = session?.access_token ? getSessionHash(session.access_token) : null;
  const secret = getOtpSecret();
  if (!sessionHash || !secret) return NextResponse.json({ error: { code: 'OTP_UNAVAILABLE' } }, { status: 503 });
  const rate = await consumeRateLimit(`super-admin-approval:${ctx.adminId}`, 3, 3600);
  if (!rate.allowed) return NextResponse.json({ error: { code: 'RATE_LIMITED' } }, { status: 429 });

  const code = createOtpCode();
  const contextHash = createHash('sha256').update(`${ctx.userId}:${targetId}:${sessionHash}`).digest('hex');
  const { data: challenge, error: challengeError } = await admin
    .from('super_admin_approval_challenges')
    .insert({
      actor_id: ctx.userId,
      target_user_id: targetId,
      session_hash: contextHash,
      code_hash: hashOtpCode(code, contextHash),
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    })
    .select('id')
    .single();
  if (challengeError || !challenge) {
    console.error('Failed to create a Super Admin approval challenge.', { code: challengeError?.code });
    return NextResponse.json({ error: { code: 'CHALLENGE_CREATE_FAILED' } }, { status: 503 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return NextResponse.json({ error: { code: 'EMAIL_NOT_CONFIGURED' } }, { status: 503 });
  const recipientName = String(target.full_name ?? targetId);
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: approvalEmail,
        subject: 'Persetujuan promosi Super Admin - LokaSponsor',
        text: `Kode persetujuan untuk mempromosikan ${recipientName} sebagai Super Admin: ${code}. Kode berlaku 10 menit.`,
        html: buildOtpEmail(code, 'Tim Kerja Kolektif'),
      }),
      cache: 'no-store',
    });
    if (!response.ok) return NextResponse.json({ error: { code: 'APPROVAL_EMAIL_FAILED' } }, { status: 502 });
  } catch {
    return NextResponse.json({ error: { code: 'APPROVAL_EMAIL_UNAVAILABLE' } }, { status: 503 });
  }
  return NextResponse.json({ data: { challengeId: challenge.id, sentTo: approvalEmail, expiresInSeconds: 600 }, error: null });
}
