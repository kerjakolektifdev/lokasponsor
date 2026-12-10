'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

type DevelopmentLog = {
  id: string;
  log_type: string;
  source: string;
  version: string;
  category: string;
  title: string;
  summary: string;
  details: Record<string, unknown> | null;
  commit_sha: string | null;
  commit_url: string | null;
  author: string | null;
  changed_files: { status: string; path: string }[] | null;
  committed_at: string | null;
  created_at: string;
};

type SecurityEvent = {
  id: string;
  event_type: string;
  severity: string;
  user_id: string | null;
  ip_hash: string | null;
  device_hash: string | null;
  subject_hash: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

const categoryLabels: Record<string, string> = {
  dev_update: 'Dev update',
  deletion: 'Penghapusan',
  feature: 'Fitur baru',
  bugfix: 'Bug fix',
  error: 'Error',
  security: 'Security',
};

function formatTime(value: string) {
  return new Date(value).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
}

export function DevelopmentLogManager({
  initialLogs,
  initialSecurityEvents,
  canWrite,
  loadError,
}: {
  initialLogs: DevelopmentLog[];
  initialSecurityEvents: SecurityEvent[];
  canWrite: boolean;
  loadError: string | null;
}) {
  const router = useRouter();
  const [category, setCategory] = useState('feature');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [releaseSummary, setReleaseSummary] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const logs = useMemo(
    () =>
      [...initialLogs].sort(
        (a, b) =>
          new Date(b.committed_at ?? b.created_at).getTime() -
          new Date(a.committed_at ?? a.created_at).getTime(),
      ),
    [initialLogs],
  );

  async function submit(
    event: FormEvent<HTMLFormElement>,
    payload: Record<string, string>,
    successMessage: string,
  ) {
    event.preventDefault();
    setPending(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/development-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        error?: { code?: string };
      };
      if (!response.ok) throw new Error(result.error?.code ?? 'DEVLOG_WRITE_FAILED');
      setTitle('');
      setSummary('');
      setReleaseSummary('');
      setMessage(successMessage);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? `Gagal menyimpan: ${error.message}` : 'Gagal menyimpan log.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="devlog-workspace">
      {loadError && (
        <p className="form-note" role="status">
          Sebagian log belum bisa dimuat. Pastikan migrasi development/security logs sudah diterapkan.
        </p>
      )}
      {canWrite && (
        <section className="card devlog-entry-tools">
          <div>
            <h2>Catat perubahan</h2>
            <p className="sub">
              Commit ke branch main masuk otomatis. Gunakan prefix <code>feat:</code>, <code>fix:</code>,{' '}
              <code>security:</code>, <code>remove:</code>, atau <code>error:</code> agar kategori commit
              terbaca dengan benar.
            </p>
          </div>
          <form
            className="devlog-form"
            onSubmit={(event) =>
              void submit(event, { action: 'entry', category, title, summary }, 'Catatan perubahan tersimpan.')
            }
          >
            <label>
              Kategori
              <select
                className="input"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                required
              >
                {Object.entries(categoryLabels).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Judul
              <input
                className="input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={180}
                required
              />
            </label>
            <label className="devlog-summary-field">
              Ringkasan
              <textarea
                className="input"
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
                maxLength={2000}
                rows={3}
                required
              />
            </label>
            <button className="btn" disabled={pending}>
              {pending ? 'Menyimpan…' : 'Simpan catatan'}
            </button>
          </form>
          <form
            className="devlog-release-form"
            onSubmit={(event) =>
              void submit(
                event,
                { action: 'release', summary: releaseSummary },
                'Rilis versi berikutnya berhasil dibuat.',
              )
            }
          >
            <label>
              Ringkasan versi berikutnya
              <input
                className="input"
                value={releaseSummary}
                onChange={(event) => setReleaseSummary(event.target.value)}
                maxLength={2000}
                required
              />
            </label>
            <button className="btn secondary" disabled={pending}>
              Buat rilis berikutnya (+0.1)
            </button>
          </form>
          {message && <p className="form-note" role="status">{message}</p>}
        </section>
      )}

      <section className="card">
        <div className="sectionhead" style={{ marginTop: 0 }}>
          <h2>Riwayat development</h2>
          <span className="pill">{logs.length} catatan</span>
        </div>
        <p className="sub">
          v0.1 dan v0.2 direkonstruksi dari Git karena belum ada tag rilis. Commit yang belum memakai prefix
          kategori dicatat sebagai Dev update.
        </p>
        {logs.length ? (
          <div className="devlog-list">
            {logs.map((log) => (
              <article className="devlog-item" key={log.id}>
                <div className="devlog-item-heading">
                  <span className="pill">{log.version}</span>
                  <span className="pill">{categoryLabels[log.category] ?? log.category}</span>
                  <small className="sub">{formatTime(log.committed_at ?? log.created_at)}</small>
                </div>
                <h3>{log.title}</h3>
                <p className="sub">{log.summary}</p>
                <div className="devlog-item-meta">
                  <span>{log.source === 'github' ? `Git · ${log.author ?? 'unknown'}` : 'Admin log'}</span>
                  {log.commit_sha && (
                    <a href={log.commit_url ?? '#'} target="_blank" rel="noreferrer">
                      {log.commit_sha.slice(0, 8)}
                    </a>
                  )}
                  {Boolean(log.changed_files?.length) && (
                    <details className="devlog-files">
                      <summary>
                        Lihat {Math.max(log.changed_files?.length ?? 0, Number(log.details?.file_count ?? 0))} file
                      </summary>
                      <ul>
                        {log.changed_files?.slice(0, 100).map((file) => (
                          <li key={`${file.status}:${file.path}`}>
                            <code>{file.status}</code> <span>{file.path}</span>
                          </li>
                        ))}
                      </ul>
                      {Boolean(log.details?.files_truncated) && (
                        <small className="sub">Daftar dibatasi 500 file untuk menjaga ukuran log.</small>
                      )}
                    </details>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="sub">Belum ada riwayat development di database.</p>
        )}
      </section>

      <section className="card">
        <div className="sectionhead" style={{ marginTop: 0 }}>
          <h2>Security events</h2>
          <span className="pill">{initialSecurityEvents.length} event</span>
        </div>
        <p className="sub">
          IP dan identitas login disimpan dalam bentuk hash; raw email, password, IP, dan user-agent tidak
          ditampilkan.
        </p>
        {initialSecurityEvents.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Event</th>
                  <th>User / identitas hash</th>
                  <th>IP hash</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {initialSecurityEvents.map((event) => (
                  <tr key={event.id}>
                    <td>{formatTime(event.created_at)}</td>
                    <td>
                      <span className={`pill ${event.severity === 'high' ? 'amber' : ''}`}>
                        {event.event_type}
                      </span>
                    </td>
                    <td>{event.user_id?.slice(0, 8) ?? event.subject_hash?.slice(0, 8) ?? '—'}</td>
                    <td>{event.ip_hash?.slice(0, 8) ?? '—'}</td>
                    <td>{String(event.details?.reason ?? event.details?.provider_error_code ?? '—')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="sub">Belum ada security event yang tercatat.</p>
        )}
      </section>
    </div>
  );
}
