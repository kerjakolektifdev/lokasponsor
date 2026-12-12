import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAuthenticatedContext } from '@/lib/supabase/auth-context';
import { createOtpCookieValue, getOtpSecret, getSessionHash, hashOtpCode } from '@/lib/auth/email-otp';
import { consumeRateLimit } from '@/lib/security/rate-limit';

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  try {
    if (!origin || new URL(origin).origin !== request.nextUrl.origin) {
      return NextResponse.json({ error: { code: 'ORIGIN_INVALID' } }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: { code: 'ORIGIN_INVALID' } }, { status: 403 });
  }
  const body = await request.json().catch(() => null) as { code?: unknown } | null;
  const code = typeof body?.code === 'string' ? body.code.replace(/\D/g, '').slice(0, 6) : '';
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 });

  const auth = await getAuthenticatedContext();
  if (!auth) return NextResponse.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 });
  const session = (await auth.supabase.auth.getSession()).data.session;
  if (!session) return NextResponse.json({ error: { code: 'UNAUTHENTICATED' } }, { status: 401 });
  const sessionHash = getSessionHash(session.access_token);
  if (!sessionHash || !getOtpSecret()) return NextResponse.json({ error: { code: 'OTP_UNAVAILABLE' } }, { status: 503 });

  const rate = await consumeRateLimit(`otp-verify:${auth.user.id}`, 10, 600);
  if (!rate.allowed) return NextResponse.json({ error: { code: 'OTP_RATE_LIMITED' } }, { status: 429 });

  const admin = createAdminClient();
  const { data: challenge } = await admin
    .from('login_email_challenges')
    .select('id,code_hash,attempts,expires_at,consumed_at')
    .eq('user_id', auth.user.id)
    .eq('session_hash', sessionHash)
    .is('consumed_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!challenge) return NextResponse.json({ error: { code: 'OTP_NOT_FOUND' } }, { status: 400 });
  if (challenge.attempts >= 5 || new Date(challenge.expires_at).getTime() <= Date.now()) {
    await admin.from('login_email_challenges').update({ consumed_at: new Date().toISOString() }).eq('id', challenge.id);
    return NextResponse.json({ error: { code: 'OTP_EXPIRED' } }, { status: 400 });
  }
  if (challenge.code_hash !== hashOtpCode(code, sessionHash)) {
    await admin.from('login_email_challenges').update({ attempts: challenge.attempts + 1 }).eq('id', challenge.id);
    return NextResponse.json({ error: { code: 'OTP_INVALID', remainingAttempts: Math.max(0, 4 - challenge.attempts) } }, { status: 400 });
  }
  await admin.from('login_email_challenges').update({ consumed_at: new Date().toISOString(), attempts: challenge.attempts }).eq('id', challenge.id);

  const expiresAt = Date.now() + 12 * 60 * 60 * 1000;
  const response = NextResponse.json({ data: { verified: true }, error: null });
  response.cookies.set({
    name: 'lokasponsor-otp',
    value: createOtpCookieValue({ userId: auth.user.id, sessionHash, expiresAt }),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(expiresAt),
  });
  response.cookies.set({
    name: 'lokasponsor-otp-required',
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(0),
  });
  return response;
}
