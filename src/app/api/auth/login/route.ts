import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getLoginFingerprints, recordFailedLogin, recordSuccessfulLogin } from '@/lib/security/login-events';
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

    await recordSuccessfulLogin(data.user.id, fingerprints);
    return NextResponse.json({ data: { userId: data.user.id }, error: null });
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
