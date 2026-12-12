import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSessionHash, verifyOtpCookieValue } from '@/lib/auth/email-otp';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookieOptions: {
        path: '/',
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const path = request.nextUrl.pathname;
      const otpFlow =
        path === '/login' ||
        path === '/api/auth/login' ||
        path === '/api/auth/otp/send' ||
        path === '/api/auth/otp/verify' ||
        path === '/auth/callback';
      const otpRequired = Boolean(request.cookies.get('lokasponsor-otp-required')?.value);
      if (otpRequired && !otpFlow) {
        const session = (await supabase.auth.getSession()).data.session;
        const sessionHash = session?.access_token ? getSessionHash(session.access_token) : null;
        const otpVerified = Boolean(sessionHash && verifyOtpCookieValue(
          request.cookies.get('lokasponsor-otp')?.value,
          sessionHash,
          user.id,
        ));
        if (!otpVerified) {
        const denied = path.startsWith('/api/')
          ? NextResponse.json({ error: { code: 'OTP_REQUIRED' } }, { status: 403 })
          : (() => {
              const destination = request.nextUrl.clone();
              destination.pathname = '/login';
              destination.search = '';
              destination.searchParams.set('error', 'otp');
              destination.searchParams.set(
                'next',
                `${request.nextUrl.pathname}${request.nextUrl.search}`,
              );
              return NextResponse.redirect(destination);
            })();

        response.cookies.getAll().forEach((cookie) => denied.cookies.set(cookie));
        response = denied;
        }
      }
    }
  }

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('X-DNS-Prefetch-Control', 'off');
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  if (
    request.nextUrl.pathname.startsWith('/admin') ||
    request.nextUrl.pathname.startsWith('/api/admin')
  ) {
    response.headers.set('Cache-Control', 'no-store, max-age=0');
    const developmentScript = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';
    response.headers.set(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' 'unsafe-inline'${developmentScript}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'`,
    );
  }
  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|_next/hmr|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
