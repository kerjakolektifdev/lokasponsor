'use client';

import { useCallback, useEffect, useState } from 'react';
import { plans } from '@/config/plans';

type User = {
  user_id: string;
  full_name: string;
  email: string;
  platform_role: string;
  admin_role: string | null;
  plan_code: string | null;
  status: string;
  last_seen_at: string | null;
  created_at: string;
  organization: { name: string } | null;
};

const planNames: Record<string, string> = {
  free: plans.free.name,
  pro: plans.pro.name,
  business: plans.business.name,
};

export function AdminUsersTable() {
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [target, setTarget] = useState<User | null>(null);
  const [action, setAction] = useState<'suspend' | 'reactivate' | 'force-logout'>('suspend');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [planTarget, setPlanTarget] = useState<User | null>(null);
  const [planLevel, setPlanLevel] = useState('1');
  const [planReason, setPlanReason] = useState('');
  const [superAdminTarget, setSuperAdminTarget] = useState<User | null>(null);
  const [challengeId, setChallengeId] = useState('');
  const [approvalCode, setApprovalCode] = useState('');
  const [approvalReason, setApprovalReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/users?q=${encodeURIComponent(query)}`, {
        cache: 'no-store',
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? 'Data tidak dapat dimuat.');
      setUsers(result.data ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  async function submit() {
    if (!target) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/users/${target.user_id}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? 'Aksi gagal.');
      setTarget(null);
      setReason('');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Aksi gagal.');
    } finally {
      setBusy(false);
    }
  }

  async function savePlan() {
      if (!planTarget) return;
      setBusy(true);
      setError('');
      try {
        const response = await fetch(`/api/admin/users/${planTarget.user_id}/plan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ level: planLevel, reason: planReason }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? 'Paket gagal diperbarui.');
        setPlanTarget(null);
        setPlanReason('');
        setNotice('Paket langganan berhasil diperbarui.');
        await load();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Paket gagal diperbarui.');
      } finally {
        setBusy(false);
      }
    }

  async function requestSuperAdminOtp() {
      if (!superAdminTarget) return;
      setBusy(true);
      setError('');
      try {
        const response = await fetch(`/api/admin/users/${superAdminTarget.user_id}/super-admin/request`, {
          method: 'POST',
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? 'OTP persetujuan gagal dikirim.');
        setChallengeId(result.data.challengeId);
        setNotice(`OTP persetujuan dikirim ke ${result.data.sentTo}.`);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'OTP persetujuan gagal dikirim.');
      } finally {
        setBusy(false);
      }
    }

  async function promoteSuperAdmin() {
      if (!superAdminTarget || !challengeId) return;
      setBusy(true);
      setError('');
      try {
        const response = await fetch(`/api/admin/users/${superAdminTarget.user_id}/super-admin/confirm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ challengeId, code: approvalCode, reason: approvalReason }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message ?? 'Promosi Super Admin gagal.');
        setSuperAdminTarget(null);
        setChallengeId('');
        setApprovalCode('');
        setApprovalReason('');
        setNotice('Role Super Admin berhasil diberikan.');
        await load();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Promosi Super Admin gagal.');
      } finally {
        setBusy(false);
      }
  }

  return (
    <>
      <div className="admin-table-tools">
        <input
          className="input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cari nama atau email…"
          aria-label="Cari pengguna"
        />
        <button className="btn secondary" onClick={() => void load()}>
          Muat ulang
        </button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-note" role="status">{notice}</p>}
      {loading ? (
        <p className="sub">Memuat pengguna…</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nama / ID</th>
                <th>Email (dimask)</th>
                <th>Organisasi</th>
                <th>Akun</th>
                <th>Paket</th>
                <th>Status</th>
                <th>Terdaftar</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.user_id}>
                  <td>
                    <b>{user.full_name || 'Tanpa nama'}</b>
                    <small className="admin-user-id">ID: <code>{user.user_id}</code></small>
                  </td>
                  <td>{user.email}</td>
                  <td>{user.organization?.name ?? '—'}</td>
                  <td>{user.admin_role === 'super_admin' ? 'Super Admin' : user.admin_role ? `Admin · ${user.admin_role}` : user.platform_role === 'platform_admin' ? 'Admin platform' : 'Pengguna'}</td>
                  <td>{planNames[user.plan_code ?? ''] ?? '—'}</td>
                  <td>
                    <span className={`pill ${user.status === 'active' ? 'green' : 'red'}`}>
                      {user.status === 'active' ? 'Aktif' : 'Ditangguhkan'}
                    </span>
                  </td>
                  <td>{new Date(user.created_at).toLocaleDateString('id-ID')}</td>
                  <td>
                    <div className="admin-actions">
                      <button
                        onClick={() => {
                          setTarget(user);
                          setAction(user.status === 'active' ? 'suspend' : 'reactivate');
                        }}
                      >
                        {user.status === 'active' ? 'Suspend' : 'Aktifkan'}
                      </button>
                      <button onClick={() => {
                        setPlanTarget(user);
                        setPlanLevel(user.plan_code === 'pro' ? '2' : user.plan_code === 'business' ? '3' : '1');
                      }}>
                        Ubah paket
                      </button>
                      {user.admin_role !== 'super_admin' && (
                        <button onClick={() => {
                          setSuperAdminTarget(user);
                          setChallengeId('');
                          setApprovalCode('');
                          setApprovalReason('');
                        }}>
                          Jadikan Super Admin
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setTarget(user);
                          setAction('force-logout');
                        }}
                      >
                        Force logout
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!users.length && <p className="sub">Tidak ada pengguna yang cocok.</p>}
        </div>
      )}
      {target && (
        <div className="dialog-backdrop" role="presentation">
          <section
            className="card reason-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-action-title"
          >
            <h2 id="admin-action-title">
              {action === 'suspend'
                ? 'Tangguhkan akun'
                : action === 'reactivate'
                  ? 'Aktifkan akun'
                  : 'Akhiri sesi pengguna'}
            </h2>
            <p className="sub">{target.full_name} · {target.email}</p>
            <label htmlFor="reason">Alasan internal (wajib)</label>
            <textarea
              id="reason"
              className="input"
              rows={4}
              minLength={8}
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Tuliskan alasan dan referensi penanganan…"
            />
            <div className="action-row">
              <button
                className="btn secondary"
                onClick={() => setTarget(null)}
                disabled={busy}
              >
                Batal
              </button>
              <button
                className="btn"
                onClick={() => void submit()}
                disabled={busy || reason.trim().length < 8}
              >
                {busy ? 'Memproses…' : 'Konfirmasi'}
              </button>
            </div>
          </section>
        </div>
      )}
      {planTarget && (
        <div className="dialog-backdrop" role="presentation">
          <section className="card reason-dialog" role="dialog" aria-modal="true" aria-labelledby="plan-title">
            <h2 id="plan-title">Ubah paket langganan</h2>
            <p className="sub">{planTarget.full_name} · {planTarget.organization?.name ?? 'Tanpa organisasi'}</p>
            <label htmlFor="plan-level">Level paket</label>
            <select id="plan-level" className="input" value={planLevel} onChange={(event) => setPlanLevel(event.target.value)}>
              <option value="1">Level 1 · Free</option>
              <option value="2">Level 2 · Pro</option>
              <option value="3">Level 3 · Business</option>
            </select>
            <label htmlFor="plan-reason">Alasan (wajib)</label>
            <textarea id="plan-reason" className="input" rows={3} minLength={8} maxLength={1000} value={planReason} onChange={(event) => setPlanReason(event.target.value)} />
            <div className="action-row">
              <button className="btn secondary" onClick={() => setPlanTarget(null)} disabled={busy}>Batal</button>
              <button className="btn" onClick={() => void savePlan()} disabled={busy || planReason.trim().length < 8}>{busy ? 'Menyimpan…' : 'Simpan paket'}</button>
            </div>
          </section>
        </div>
      )}
      {superAdminTarget && (
        <div className="dialog-backdrop" role="presentation">
          <section className="card reason-dialog" role="dialog" aria-modal="true" aria-labelledby="super-admin-title">
            <h2 id="super-admin-title">Promosikan menjadi Super Admin</h2>
            <p className="sub">{superAdminTarget.full_name} · {superAdminTarget.email}</p>
            <p className="form-note">OTP persetujuan hanya dikirim ke kerjakolektifcs@gmail.com. Kode berlaku 10 menit.</p>
            {!challengeId ? (
              <button className="btn" onClick={() => void requestSuperAdminOtp()} disabled={busy}>
                {busy ? 'Mengirim OTP…' : 'Kirim OTP persetujuan'}
              </button>
            ) : (
              <>
                <div className="formfield">
                  <label htmlFor="approval-code">OTP dari email pusat</label>
                  <input id="approval-code" className="input" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={approvalCode} onChange={(event) => setApprovalCode(event.target.value.replace(/\D/g, '').slice(0, 6))} />
                </div>
                <div className="formfield">
                  <label htmlFor="approval-reason">Alasan promosi (wajib)</label>
                  <textarea id="approval-reason" className="input" rows={3} minLength={8} maxLength={1000} value={approvalReason} onChange={(event) => setApprovalReason(event.target.value)} />
                </div>
                <button className="btn" onClick={() => void promoteSuperAdmin()} disabled={busy || approvalCode.length !== 6 || approvalReason.trim().length < 8}>
                  {busy ? 'Memverifikasi…' : 'Verifikasi OTP & promosikan'}
                </button>
              </>
            )}
            <div className="action-row">
              <button className="btn secondary" onClick={() => setSuperAdminTarget(null)} disabled={busy}>Batal</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
