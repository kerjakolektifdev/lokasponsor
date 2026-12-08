'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/layout/PageHeader';
import { createClient } from '@/lib/supabase/browser';
import { useRouter, useSearchParams } from 'next/navigation';

const totpFactorName = 'LokaSponsor Authenticator';

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function SecuritySettings() {
 const router=useRouter();
 const searchParams=useSearchParams();
 const adminMfaRequired=searchParams.get('admin_mfa')==='required';
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [factorId, setFactorId] = useState('');
  const [pendingFactorId, setPendingFactorId] = useState('');
  const [qr, setQr] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState(false);
  const [factorsReady, setFactorsReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadFactors() {
      try {
        const { data, error } = await createClient().auth.mfa.listFactors();
        if (error) throw error;
        if (!active) return;

        const factors = data?.all ?? [];
        const verifiedFactor = factors.find(
          (factor) => factor.factor_type === 'totp' && factor.status === 'verified',
        );
        if (verifiedFactor) {
          setVerified(true);
          setFactorId(verifiedFactor.id);
          return;
        }

        const pendingFactor = factors.find(
          (factor) =>
            factor.factor_type === 'totp' &&
            factor.status === 'unverified' &&
            factor.friendly_name === totpFactorName,
        );
        if (pendingFactor) setPendingFactorId(pendingFactor.id);
      } catch (error) {
        if (active) setMessage(getErrorMessage(error, 'Status autentikasi dua faktor belum dapat diperiksa.'));
      } finally {
        if (active) setFactorsReady(true);
      }
    }

    void loadFactors();
    return () => {
      active = false;
    };
  }, []);

  async function beginEnrollment(supabase: ReturnType<typeof createClient>) {
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: totpFactorName,
    });
    if (error) throw error;

    setFactorId(data.id);
    setPendingFactorId('');
    setQr(data.totp.qr_code.trimEnd());
    setSecret(data.totp.secret);
    setMessage('Pindai QR dengan aplikasi authenticator, lalu masukkan kode enam digit.');
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) throw error;
      setPassword('');
      setMessage('Password berhasil diperbarui.');
    } catch (error) {
      setMessage(getErrorMessage(error, 'Password gagal diperbarui.'));
    } finally {
      setBusy(false);
    }
  }

  async function enroll() {
    setBusy(true);
    setMessage('');
    try {
      await beginEnrollment(createClient());
    } catch (error) {
      setMessage(getErrorMessage(error, 'Pendaftaran 2FA gagal.'));
    } finally {
      setBusy(false);
    }
  }

  async function restartPendingEnrollment() {
    if (!pendingFactorId) return;

    setBusy(true);
    setMessage('');
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.unenroll({ factorId: pendingFactorId });
      if (error) throw error;

      setPendingFactorId('');
      await beginEnrollment(supabase);
    } catch (error) {
      setMessage(getErrorMessage(error, 'Setup 2FA lama belum dapat dihapus.'));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setMessage('');
    try {
      const supabase = createClient();
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;

      const { error } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code,
      });
      if (error) throw error;

      setVerified(true);
      setQr('');
      setSecret('');
      setCode('');
      setMessage('Autentikasi dua faktor berhasil diaktifkan.');
      if(adminMfaRequired){
        setTimeout(()=>router.replace('/admin/support'),300);
      }
    } catch (error) {
      setMessage(getErrorMessage(error, 'Kode autentikasi tidak valid.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell active="Pengaturan">
      <div className="content">
        <PageHeader
          eyebrow="SETTINGS / SECURITY"
          title="Keamanan akun"
          description="Perbarui password dan aktifkan autentikasi dua faktor."
        />
        <div className="grid two">
          <form className="card" onSubmit={updatePassword}>
            <h2>Ganti password</h2>
            <div className="formfield">
              <label htmlFor="password">Password baru</label>
              <input
                id="password"
                className="input"
                type="password"
                minLength={10}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <button className="btn" disabled={busy}>Perbarui password</button>
          </form>

          <section className="card">
            <h2>Autentikasi dua faktor</h2>
            {adminMfaRequired && verified ? (
              <>
                <p className="sub">
                  Authenticator aktif. Masukkan kode terbaru untuk memverifikasi sesi dan membuka Admin Console.
                </p>
                <div className="formfield">
                  <label htmlFor="code">Kode authenticator 6 digit</label>
                  <input id="code" className="input" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event)=>setCode(event.target.value)} />
                </div>
                <button type="button" className="btn" onClick={()=>void verify()} disabled={busy||code.length!==6}>
                  {busy?'Memverifikasi…':'Verifikasi & buka Admin Console'}
                </button>
              </>
            ) : verified ? (
              <span className="pill green">TOTP aktif</span>
            ) : !factorsReady ? (
              <p className="sub">Memeriksa status autentikasi dua faktor…</p>
            ) : pendingFactorId && !factorId ? (
              <>
                <p className="sub">
                  Setup 2FA sebelumnya masih tertunda. Hapus setup itu untuk membuat QR baru.
                </p>
                <button
                  type="button"
                  className="btn"
                  onClick={() => void restartPendingEnrollment()}
                  disabled={busy}
                >
                  Hapus setup lama &amp; buat QR baru
                </button>
              </>
            ) : !factorId ? (
              <>
                <p className="sub">
                  Tambahkan authenticator untuk perlindungan login tambahan.
                </p>
                <button type="button" className="btn" onClick={() => void enroll()} disabled={busy}>
                  Aktifkan 2FA
                </button>
              </>
            ) : (
              <>
                <Image
                  className="totp-qr"
                  src={qr.trimEnd()}
                  width={220}
                  height={220}
                  unoptimized
                  alt="QR code authenticator"
                />
                <p className="sub">Secret manual: <code>{secret}</code></p>
                <div className="formfield">
                  <label htmlFor="code">Kode 6 digit</label>
                  <input
                    id="code"
                    className="input"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn"
                  onClick={() => void verify()}
                  disabled={busy || code.length !== 6}
                >
                  Verifikasi 2FA
                </button>
              </>
            )}
          </section>
        </div>
        {message && <p className="form-note" role="status">{message}</p>}
      </div>
    </AppShell>
  );
}
