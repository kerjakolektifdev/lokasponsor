'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, Suspense, useState } from 'react';
import { getSafeRedirectPath } from '@/lib/auth/redirect';
import { createClient } from '@/lib/supabase/browser';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [canResendVerification, setCanResendVerification] = useState(false);
  const [busy, setBusy] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Memeriksa akun…');
  const [otpRequired, setOtpRequired] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNavigating(false);
    setLoadingMessage('Memeriksa email dan password…');
    setMessage('');
    setCanResendVerification(false);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const result = (await response.json()) as {
        data?: { userId: string; otpRequired?: boolean };
        error?: { code?: string; message?: string };
      };
      if (!response.ok) {
        if (result.error?.code === 'EMAIL_NOT_CONFIRMED') {
          setCanResendVerification(true);
          setMessage(result.error.message ?? 'Email belum diverifikasi. Verifikasi email sebelum masuk.');
          return;
        }
        throw new Error(result.error?.message ?? 'Email atau password tidak sesuai.');
      }
      const supabase = createClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
      if (sessionError || !sessionData.user || sessionData.user.id !== result.data?.userId) {
        throw new Error('Sesi login belum siap. Silakan coba kembali.');
      }
      const user = sessionData.user;
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('status')
        .eq('user_id', user.id)
        .maybeSingle();
      if (profileError || !profile || profile.status === 'suspended') {
        await supabase.auth.signOut();
        if (profile?.status === 'suspended') {
          setNavigating(true);
          setLoadingMessage('Mengalihkan ke informasi akun…');
          router.replace('/account-suspended');
        } else {
          router.replace('/login?error=account');
        }
        return;
      }
      if (result.data?.otpRequired) {
        setOtpRequired(true);
        setLoadingMessage('Mengirim kode OTP ke email…');
        setBusy(true);
        const otpResponse = await fetch('/api/auth/otp/send', { method: 'POST' });
        const otpResult = await otpResponse.json().catch(() => null);
        if (!otpResponse.ok) throw new Error(otpResult?.error?.message ?? 'Kode OTP belum dapat dikirim.');
        setMessage('Masukkan kode 6 digit yang dikirim ke email kamu.');
        setBusy(false);
        return;
      }
      const next = getSafeRedirectPath(params.get('next'));
      setNavigating(true);
      setLoadingMessage('Login berhasil. Menyiapkan workspace…');
      router.replace(next);
      router.refresh();
    } catch (error) {
      setNavigating(false);
      setMessage(error instanceof Error ? error.message : 'Email atau password tidak sesuai.');
    } finally {
      setBusy(false);
    }
  }
  async function resendVerification() {
    setBusy(true);
    setNavigating(false);
    setLoadingMessage('Mengirim email verifikasi…');
    setMessage('');
    try {
      const { error } = await createClient().auth.resend({ type: 'signup', email: email.trim() });
      if (error) throw error;
      setMessage('Jika akun memerlukan verifikasi, email verifikasi akan dikirim.');
      setCanResendVerification(false);
    } catch {
      setMessage('Email verifikasi belum dapat dikirim. Coba kembali nanti.');
    } finally {
      setBusy(false);
    }
  }
  async function resendOtp() {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/auth/otp/send', { method: 'POST' });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message ?? 'Kode OTP belum dapat dikirim.');
      setMessage('Kode OTP baru telah dikirim ke email kamu.');
      setOtpCode('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Kode OTP belum dapat dikirim.');
    } finally {
      setBusy(false);
    }
  }
  async function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNavigating(false);
    setLoadingMessage('Memverifikasi kode keamanan…');
    setMessage('');
    try {
      const response = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: otpCode }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message ?? 'Kode OTP tidak valid.');
      const next = getSafeRedirectPath(params.get('next'));
      setNavigating(true);
      setLoadingMessage('Verifikasi berhasil. Menyiapkan workspace…');
      router.replace(next);
      router.refresh();
    } catch (error) {
      setNavigating(false);
      setMessage(error instanceof Error ? error.message : 'Kode autentikasi tidak valid.');
    } finally {
      setBusy(false);
    }
  }
  const callbackError = params.get('error');
  const displayMessage = message || (
    callbackError === 'verification'
      ? 'Tautan verifikasi atau pemulihan tidak valid atau kedaluwarsa.'
      : callbackError === 'auth'
        ? 'Sesi keamanan belum dapat diverifikasi. Silakan coba kembali.'
        : callbackError === 'otp'
        ? 'Kode OTP diperlukan sebelum melanjutkan.'
        : callbackError === 'account'
        ? 'Status akun belum dapat diverifikasi. Silakan coba kembali atau hubungi administrator.'
        : ''
  );
  return (
    <main className="auth-layout">
      <section className="auth-aside">
        <Link href="/" className="brand">
          <span className="brandmark">L</span>LokaSponsor
        </Link>
        <h1>Setiap peluang sponsor, lebih terarah.</h1>
        <p>Kelola proposal, brand, dan hubungan sponsorship dari satu workspace.</p>
      </section>
      <section className="auth-main">
        <div className="auth-card">
          <Link href="/" className="sub">
            ← Kembali ke beranda
          </Link>
          {otpRequired ? (
            <>
              <h1>Verifikasi kode email</h1>
              <p className="sub">Masukkan kode 6 digit yang dikirim ke email akun kamu.</p>
              <form onSubmit={verifyOtp}>
                <div className="formfield">
                  <label htmlFor="otp-code">Kode OTP</label>
                  <input
                    id="otp-code"
                    className="input"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                  />
                </div>
                <button
                  className="btn"
                  style={{ width: '100%', marginTop: 10 }}
                  disabled={busy || otpCode.length !== 6}
                >
                  {busy ? 'Memverifikasi…' : 'Verifikasi & masuk'}
                </button>
                <button
                  type="button"
                  className="btn secondary"
                  style={{ width: '100%', marginTop: 10 }}
                  disabled={busy}
                  onClick={() => void resendOtp()}
                >
                  Kirim ulang kode
                </button>
              </form>
            </>
          ) : (
            <>
              <h1>Selamat datang kembali</h1>
              <p className="sub">Masuk untuk melanjutkan workspace kamu.</p>
              <form onSubmit={submit}>
                <div className="formfield">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    className="input"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nama@email.com"
                  />
                </div>
                <div className="formfield">
                  <label htmlFor="password">Password</label>
                  <input
                    id="password"
                    className="input"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Password kamu"
                  />
                </div>
                <div className="auth-links">
                  <Link href="/forgot-password">Lupa password?</Link>
                </div>
                <button
                  className="btn"
                  style={{ width: '100%', marginTop: 10 }}
                  disabled={busy}
                >
                  {busy ? 'Memeriksa akun…' : 'Masuk'}
                </button>
              </form>
              {canResendVerification && (
                <button
                  type="button"
                  className="btn secondary"
                  style={{ width: '100%', marginTop: 10 }}
                  onClick={() => void resendVerification()}
                  disabled={busy}
                >
                  Kirim ulang email verifikasi
                </button>
              )}
              <p className="sub" style={{ marginTop: 20 }}>
                Belum punya akun?{' '}
                <Link href="/register" className="text-link">
                  Daftar gratis
                </Link>
              </p>
            </>
          )}
          {displayMessage && (
            <p className="form-error" role="alert">
              {displayMessage}
            </p>
          )}
        </div>
      </section>
      {(busy || navigating) && (
        <div className="auth-loading-overlay" role="status" aria-live="polite">
          <div className="auth-loading-card">
            <span className="auth-loading-spinner" aria-hidden="true" />
            <div>
              <strong>{navigating ? 'Menyiapkan workspace' : 'Tunggu sebentar'}</strong>
              <p>{loadingMessage}</p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
export default function Login(){return <Suspense fallback={<main className="auth-main">Memuat…</main>}><LoginForm/></Suspense>}
