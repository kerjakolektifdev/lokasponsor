'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';

type Choice = { id: string; title: string };
type Brand = { id: string; name: string };

export function BulkPitchComposer({
  proposals,
  brands,
}: {
  proposals: Choice[];
  brands: Brand[];
}) {
  const [proposalId, setProposalId] = useState(proposals[0]?.id ?? '');
  const [brandIds, setBrandIds] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [dealValue, setDealValue] = useState('0');
  const [probability, setProbability] = useState('0.25');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  function toggleBrand(id: string) {
    setBrandIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    let created = 0;
    const failures: string[] = [];

    for (const brandId of brandIds) {
      const brandName = brands.find((brand) => brand.id === brandId)?.name ?? 'Brand';
      try {
        const response = await fetch('/api/pitches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            proposalId,
            brandId,
            subject,
            body,
            dealValue: Number(dealValue),
            probability: Number(probability),
          }),
        });
        const result = (await response.json()) as { error?: { message?: string } };
        if (!response.ok) {
          failures.push(`${brandName}: ${result.error?.message ?? 'gagal dibuat'}`);
          continue;
        }
        created += 1;
        setBrandIds((current) => current.filter((id) => id !== brandId));
      } catch {
        failures.push(`${brandName}: layanan tidak tersedia`);
      }
    }

    setMessage(
      [
        created ? `${created} draft berhasil dibuat.` : '',
        failures.length ? `Belum berhasil: ${failures.join('; ')}` : '',
      ]
        .filter(Boolean)
        .join(' '),
    );
    setBusy(false);
  }

  return (
    <>
      <form className="card form-card" onSubmit={submit}>
        <div className="formfield">
          <label htmlFor="proposal">Proposal</label>
          <select
            id="proposal"
            className="input"
            required
            value={proposalId}
            onChange={(event) => setProposalId(event.target.value)}
          >
            <option value="">Pilih proposal</option>
            {proposals.map((proposal) => (
              <option key={proposal.id} value={proposal.id}>
                {proposal.title}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="formfield">
          <legend>Brand tujuan</legend>
          {brands.map((brand) => (
            <label className="scope-choice" key={brand.id}>
              <input
                type="checkbox"
                checked={brandIds.includes(brand.id)}
                onChange={() => toggleBrand(brand.id)}
              />
              {brand.name}
            </label>
          ))}
          {!brands.length && <p className="sub">Belum ada brand yang tersedia.</p>}
        </fieldset>
        <div className="formfield">
          <label htmlFor="subject">Subjek</label>
          <input
            id="subject"
            className="input"
            required
            minLength={3}
            maxLength={160}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
        </div>
        <div className="formfield">
          <label htmlFor="body">Isi pitch</label>
          <textarea
            id="body"
            className="input"
            rows={8}
            required
            minLength={20}
            maxLength={12000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Perkenalkan program dan alasan brand relevan."
          />
        </div>
        <div className="grid two">
          <div className="formfield">
            <label htmlFor="deal-value">Estimasi nilai deal (IDR)</label>
            <input
              id="deal-value"
              className="input"
              type="number"
              min="0"
              step="1"
              value={dealValue}
              onChange={(event) => setDealValue(event.target.value)}
            />
          </div>
          <div className="formfield">
            <label htmlFor="probability">Probabilitas</label>
            <select
              id="probability"
              className="input"
              value={probability}
              onChange={(event) => setProbability(event.target.value)}
            >
              <option value="0.1">10%</option>
              <option value="0.25">25%</option>
              <option value="0.5">50%</option>
              <option value="0.75">75%</option>
              <option value="1">100%</option>
            </select>
          </div>
        </div>
        <div className="action-row">
          <button className="btn" disabled={busy || !proposalId || !brandIds.length}>
            {busy ? 'Membuat draft…' : `Buat ${brandIds.length || ''} draft`}
          </button>
          <Link href="/pitching" className="btn secondary">
            Kembali
          </Link>
        </div>
        {message && <p className="form-note" role="status">{message}</p>}
        <p className="sub">
          Setiap brand menerima draft terpisah. Tidak ada email yang dikirim dari halaman ini.
        </p>
      </form>
    </>
  );
}
