import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedContext } from '@/lib/supabase/auth-context';
import { createOtpCode, getOtpSecret, getSessionHash, hashOtpCode } from '@/lib/auth/email-otp';
import { consumeRateLimit } from '@/lib/security/rate-limit';
import { buildOtpEmail } from '@/lib/email/otp-template';

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  try {
    if (!origin || new URL(origin).origin !== request.nextUrl.origin) {
      return NextResponse.json({ error: { code: 'ORIGIN_INVALID' } }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: { code: 'ORIGIN_INVALID' } }, { status: 403 });
  }

  const auth = await getAuthenticatedContext();
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 });
  const session = (await auth.supabase.auth.getSession()).data.session;
  if (!session) return NextResponse.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 });
  const sessionHash = getSessionHash(session.access_token);
  if (!sessionHash) return NextResponse.json({ error: { code: 'LOGIN_UNAVAILABLE' } }, { status: 503 });

  const admin = createAdminClient();
  const [{ data: adminRecord }, { data: membership }] = await Promise.all([
    admin.from('admin_users').select('id,is_active').eq('user_id', auth.user.id).maybeSingle(),
    admin.from('memberships').select('organization_id,organizations(plan_cache)').eq('user_id', auth.user.id).order('created_at', { ascending: true }).limit(1).maybeSingle(),
  ]);
  const orgId = membership?.organization_id as string | undefined;
  let planCode = 'free';
  if (orgId) {
    const { data: orgSubscription } = await admin.from('subscriptions').select('plan_code,status').eq('organization_id', orgId).maybeSingle();
    const organizations = membership?.organizations as
      | { plan_cache?: string }
      | Array<{ plan_cache?: string }>
      | null
      | undefined;
    const cachedPlan = Array.isArray(organizations) ? organizations[0]?.plan_cache : organizations?.plan_cache;
    planCode = orgSubscription?.plan_code ?? cachedPlan ?? 'free';
  }
  const adminRequired = Boolean(adminRecord?.is_active);
  const paidRequired = ['pro', 'business'].includes(String(planCode).toLowerCase());
  if (!adminRequired && !paidRequired) {
    return NextResponse.json({ error: { code: 'OTP_NOT_REQUIRED' } }, { status: 400 });
  }

  const secret = getOtpSecret();
  if (!secret) return NextResponse.json({ error: { code: 'OTP_UNAVAILABLE' } }, { status: 503 });
  const rate = await consumeRateLimit(`otp-send:${auth.user.id}`, 3, 600);
  if (!rate.allowed) return NextResponse.json({ error: { code: 'OTP_RATE_LIMITED' } }, { status: 429 });

  const email = auth.user.email;
  if (!email) return NextResponse.json({ error: { code: 'EMAIL_NOT_AVAILABLE' } }, { status: 400 });
  const code = createOtpCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  await admin.from('login_email_challenges').delete().eq('user_id', auth.user.id).eq('consumed_at', null);
  const { error: challengeError } = await admin.from('login_email_challenges').insert({
    user_id: auth.user.id,
    email,
    code_hash: hashOtpCode(code, sessionHash),
    session_hash: sessionHash,
    attempts: 0,
    expires_at: expiresAt,
  });
  if (challengeError) return NextResponse.json({ error: { code: 'OTP_UNAVAILABLE' } }, { status: 503 });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return NextResponse.json({ error: { code: 'EMAIL_NOT_CONFIGURED' } }, { status: 503 });
  const name = String(auth.user.user_metadata?.full_name ?? auth.user.user_metadata?.name ?? 'Pengguna');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: email,
        subject: 'Kode login LokaSponsor',
        text: `Kode login LokaSponsor kamu: ${code}. Kode berlaku 10 menit.`,
        html: buildOtpEmail(code, name),
      }),
      cache: 'no-store',
    });
    if (!response.ok) return NextResponse.json({ error: { code: 'OTP_EMAIL_FAILED' } }, { status: 502 });
  } catch {
    return NextResponse.json({ error: { code: 'OTP_EMAIL_UNAVAILABLE' } }, { status: 503 });
  }
  return NextResponse.json({ data: { sent: true, expiresInSeconds: 600 }, error: null });
}
