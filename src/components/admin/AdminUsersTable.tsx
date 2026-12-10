'use client';

import { useCallback, useEffect, useState } from 'react';
import { plans } from '@/config/plans';

type User = {
  user_id: string;
  full_name: string;
  email: string;
  platform_role: string;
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
  const [target, setTarget] = useState<User | null>(null);
  const [action, setAction] = useState<'suspend' | 'reactivate' | 'force-logout'>('suspend');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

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
                  <td>{user.platform_role === 'platform_admin' ? 'Admin platform' : 'Pengguna'}</td>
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
    </>
  );
}
