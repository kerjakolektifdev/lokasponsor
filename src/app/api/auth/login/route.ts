import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getLoginFingerprints, recordFailedLogin, recordSuccessfulLogin } from '@/lib/security/login-events';
import { consumeRateLimit } from '@/lib/security/rate-limit';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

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

    const admin = createAdminClient();
    const [{ data: adminRecord }, { data: membership }] = await Promise.all([
      admin.from('admin_users').select('is_active').eq('user_id', data.user.id).maybeSingle(),
      admin
        .from('memberships')
        .select('organization_id, organizations(plan_cache)')
        .eq('user_id', data.user.id)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);
    let planCode = 'free';
    if (membership?.organization_id) {
      const { data: subscription } = await admin
        .from('subscriptions')
        .select('plan_code')
        .eq('organization_id', membership.organization_id)
        .maybeSingle();
      planCode =
        subscription?.plan_code ??
        (
          Array.isArray(
            (membership as unknown as { organizations?: { plan_cache?: string } | Array<{ plan_cache?: string }> }).organizations,
          )
            ? (
                (membership as unknown as { organizations: Array<{ plan_cache?: string }> }).organizations[0]?.plan_cache
              )
            : (
                (membership as unknown as { organizations?: { plan_cache?: string } }).organizations?.plan_cache
              )
        ) ??
        'free';
    }
    const otpRequired =
      Boolean(adminRecord?.is_active) ||
      ['pro', 'business'].includes(String(planCode).toLowerCase());
    await recordSuccessfulLogin(data.user.id, fingerprints);
    const response = NextResponse.json(
      { data: { userId: data.user.id, otpRequired }, error: null },
      { status: otpRequired ? 202 : 200 },
    );
    if (otpRequired) {
      response.cookies.set({
        name: 'lokasponsor-otp-required',
        value: '1',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });
    } else {
      response.cookies.set({
        name: 'lokasponsor-otp-required',
        value: '',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        expires: new Date(0),
      });
      response.cookies.set({
        name: 'lokasponsor-otp',
        value: '',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        expires: new Date(0),
      });
    }
    return response;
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
