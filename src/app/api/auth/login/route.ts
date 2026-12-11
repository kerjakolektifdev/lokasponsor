import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getLoginFingerprints, recordFailedLogin, recordSuccessfulLogin } from '@/lib/security/login-events';
import { consumeRateLimit } from '@/lib/security/rate-limit';
import { createClient } from '@/lib/supabase/server';

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(1024),
});

export async function POST(request: NextRequest) {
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

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Masukkan email dan password yang valid.' } },
      { status: 400 },
    );
  }

  const fingerprints = getLoginFingerprints(request, parsed.data.email);

  try {
    if (!fingerprints.subjectHash) {
      return NextResponse.json({ error: { code: 'LOGIN_UNAVAILABLE' } }, { status: 503 });
    }

    const limits = await Promise.all([
      consumeRateLimit(`login-account:${fingerprints.subjectHash}`, 10, 900),
      ...(fingerprints.ipHash
        ? [consumeRateLimit(`login-ip:${fingerprints.ipHash}`, 60, 60)]
        : []),
    ]);
    const blockedLimits = limits.filter((limit) => !limit.allowed);
    if (blockedLimits.length) {
      const retryAfter = Math.max(
        1,
        ...blockedLimits.map((limit) =>
          Math.ceil((new Date(limit.resetAt).getTime() - Date.now()) / 1000),
        ),
      );
      return NextResponse.json(
        { error: { code: 'RATE_LIMITED' } },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } },
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error || !data.user) {
      await recordFailedLogin(fingerprints, error?.code ?? null);
      const emailUnconfirmed = error?.code === 'email_not_confirmed';
      return NextResponse.json(
        {
          error: {
            code: emailUnconfirmed ? 'EMAIL_NOT_CONFIRMED' : 'LOGIN_FAILED',
            message: emailUnconfirmed
              ? 'Email belum diverifikasi. Verifikasi email sebelum masuk.'
              : 'Email atau password tidak sesuai.',
          },
        },
        { status: emailUnconfirmed ? 403 : 401 },
      );
    }

    const { data: assurance, error: assuranceError } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assuranceError || !assurance) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: { code: 'AUTHENTICATION_VERIFICATION_UNAVAILABLE' } },
        { status: 503 },
      );
    }

    const mfaRequired = assurance.nextLevel === 'aal2' && assurance.currentLevel !== 'aal2';
    await recordSuccessfulLogin(data.user.id, fingerprints);
    return NextResponse.json(
      { data: { userId: data.user.id, mfaRequired }, error: null },
      { status: mfaRequired ? 202 : 200 },
    );
  } catch (error) {
    console.error('Password login request failed.', {
      errorName: error instanceof Error ? error.name : 'UnknownError',
    });
    return NextResponse.json(
      { error: { code: 'LOGIN_UNAVAILABLE', message: 'Layanan masuk belum tersedia.' } },
      { status: 503 },
    );
  }
}
