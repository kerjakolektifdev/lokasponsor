'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/browser';

const passwordSchema = z.string()
  .min(10, 'Password minimal 10 karakter.')
  .regex(/[A-Za-z]/, 'Password harus memiliki huruf.')
  .regex(/[0-9]/, 'Password harus memiliki angka.');

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    void createClient().auth.getUser().then(({ data, error }) => {
      if (!active) return;
      setReady(Boolean(data.user && !error));
      if (error || !data.user) setMessage('Tautan tidak valid atau kedaluwarsa. Minta tautan pemulihan baru.');
    });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    const validated = passwordSchema.safeParse(password);
    if (!validated.success) {
      setMessage(validated.error.issues[0]?.message ?? 'Password tidak memenuhi persyaratan.');
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: validated.data });
      if (error) throw error;
      setMessage('Password berhasil diperbarui. Mengalihkan ke workspace…');
      window.setTimeout(() => {
        router.replace('/dashboard');
        router.refresh();
      }, 800);
    } catch {
      setMessage('Password belum dapat diperbarui. Tautan mungkin tidak valid atau kedaluwarsa.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-register"><div className="card auth-register-card"><Link href="/" className="brand"><span className="brandmark">L</span>LokaSponsor</Link><h1>Password baru</h1><p className="sub">Gunakan minimal 10 karakter, gabungan huruf dan angka.</p>{ready&&<form onSubmit={submit}><div className="formfield"><label htmlFor="password">Password baru</label><input id="password" className="input" type="password" autoComplete="new-password" minLength={10} required value={password} onChange={event=>setPassword(event.target.value)}/></div><button className="btn" disabled={busy}>{busy?'Menyimpan…':'Simpan password'}</button></form>}{message&&<p className="form-note" role="status">{message}</p>}{!ready&&<Link href="/forgot-password" className="text-link">Minta tautan pemulihan baru</Link>}</div></main>;
}
