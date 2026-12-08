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
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(''); setCanResendVerification(false);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        if (error.code === 'email_not_confirmed') {
          setCanResendVerification(true);
          setMessage('Email belum diverifikasi. Verifikasi email sebelum masuk.');
          return;
        }
        throw error;
      }
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('status')
        .eq('user_id', data.user.id)
        .maybeSingle();
      if (profileError || !profile || profile.status === 'suspended') {
        await supabase.auth.signOut();
        router.replace(profile?.status === 'suspended' ? '/account-suspended' : '/login?error=account');
        return;
      }
      const {data:assurance,error:assuranceError}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if(assuranceError)throw assuranceError;
      if(assurance.nextLevel==='aal2'&&assurance.currentLevel!=='aal2'){
        const {data:factors,error:factorsError}=await supabase.auth.mfa.listFactors();
        if(factorsError)throw factorsError;
        const factor=factors.all.find(item=>item.factor_type==='totp'&&item.status==='verified');
        if(factor){
          setMfaFactorId(factor.id);
          setMfaRequired(true);
          setMessage('Masukkan kode dari aplikasi authenticator untuk melanjutkan.');
          return;
        }
      }
      const next = getSafeRedirectPath(params.get('next'));
      router.replace(next); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Email atau password tidak sesuai.'); }
    finally { setBusy(false); }
  }
  async function resendVerification() {
    setBusy(true);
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
  async function verifyMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const supabase=createClient();
      const {data:challenge,error:challengeError}=await supabase.auth.mfa.challenge({factorId:mfaFactorId});
      if(challengeError)throw challengeError;
      const {error}=await supabase.auth.mfa.verify({factorId:mfaFactorId,challengeId:challenge.id,code:mfaCode});
      if(error)throw error;
      const next = getSafeRedirectPath(params.get('next'));
      router.replace(next); router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Kode autentikasi tidak valid.');
    } finally {
      setBusy(false);
    }
  }
  const callbackError = params.get('error');
  const displayMessage = message || (
    callbackError === 'verification'
      ? 'Tautan verifikasi atau pemulihan tidak valid atau kedaluwarsa.'
      : callbackError === 'account'
        ? 'Status akun belum dapat diverifikasi. Silakan coba kembali atau hubungi administrator.'
        : ''
  );
  return <main className="auth-layout"><section className="auth-aside"><Link href="/" className="brand"><span className="brandmark">L</span>LokaSponsor</Link><h1>Setiap peluang sponsor, lebih terarah.</h1><p>Kelola proposal, brand, dan hubungan sponsorship dari satu workspace.</p></section><section className="auth-main"><div className="auth-card"><Link href="/" className="sub">← Kembali ke beranda</Link>{mfaRequired?<><h1>Verifikasi autentikasi dua faktor</h1><p className="sub">Masukkan kode 6 digit dari aplikasi authenticator.</p><form onSubmit={verifyMfa}><div className="formfield"><label htmlFor="mfa-code">Kode authenticator</label><input id="mfa-code" className="input" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={mfaCode} onChange={e=>setMfaCode(e.target.value)} placeholder="123456"/></div><button className="btn" style={{width:'100%',marginTop:10}} disabled={busy||mfaCode.length!==6}>{busy?'Memverifikasi…':'Verifikasi & masuk'}</button></form></>:<><h1>Selamat datang kembali</h1><p className="sub">Masuk untuk melanjutkan workspace kamu.</p><form onSubmit={submit}><div className="formfield"><label htmlFor="email">Email</label><input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com"/></div><div className="formfield"><label htmlFor="password">Password</label><input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password kamu"/></div><div className="auth-links"><Link href="/forgot-password">Lupa password?</Link></div><button className="btn" style={{width:'100%',marginTop:10}} disabled={busy}>{busy?'Memeriksa akun…':'Masuk'}</button></form>{canResendVerification&&<button type="button" className="btn secondary" style={{width:'100%',marginTop:10}} onClick={()=>void resendVerification()} disabled={busy}>Kirim ulang email verifikasi</button>}<p className="sub" style={{marginTop:20}}>Belum punya akun? <Link href="/register" className="text-link">Daftar gratis</Link></p></>}{displayMessage&&<p className="form-error" role="alert">{displayMessage}</p>}</div></section></main>;
}
export default function Login(){return <Suspense fallback={<main className="auth-main">Memuat…</main>}><LoginForm/></Suspense>}
