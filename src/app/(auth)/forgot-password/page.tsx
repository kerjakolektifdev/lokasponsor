'use client';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { getConfiguredAppUrl } from '@/lib/auth/redirect';
import { createClient } from '@/lib/supabase/browser';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${getConfiguredAppUrl(window.location.origin)}/auth/callback?next=/reset-password`,
      });
      if (error) throw error;
      setMessage('Jika email terdaftar, instruksi pemulihan akan dikirim. Periksa kotak masuk kamu.');
    } catch {
      setMessage('Permintaan belum dapat diproses. Coba kembali nanti.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-register"><div className="card auth-register-card"><Link href="/" className="brand"><span className="brandmark">L</span>LokaSponsor</Link><h1>Atur ulang password</h1><p className="sub">Masukkan email akun untuk menerima tautan pemulihan.</p><form onSubmit={submit}><div className="formfield"><label htmlFor="email">Email</label><input id="email" className="input" type="email" required value={email} onChange={event=>setEmail(event.target.value)} autoComplete="email"/></div><button className="btn" disabled={busy}>{busy?'Mengirim…':'Kirim tautan pemulihan'}</button></form>{message&&<p className="form-note" role="status">{message}</p>}<Link href="/login" className="text-link">Kembali ke masuk</Link></div></main>;
}
