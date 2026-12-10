import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/layout/PageHeader';

const updates = [
  {
    version: '1.1',
    date: '7 Desember 2026',
    title: 'Peningkatan workspace',
    items: [
      'Proposal kini tersimpan ke database organisasi dan mendukung riwayat versi.',
      'Ekspor proposal DOCX dan PDF tersedia.',
      'Database brand, matchmaker, pitching, dan pipeline menggunakan data workspace.',
      'Admin Console mendapat tindakan suspend, aktifkan, dan force logout dengan alasan wajib.',
    ],
  },
  {
    version: '1.0',
    date: '7 Desember 2026',
    title: 'Rilis fondasi LokaSponsor',
    items: [
      'Landing page dan dashboard sponsorship.',
      'Konfigurasi paket Free, Pro, dan Business.',
      'Skema Supabase multi-tenant dan kontrol akses dasar.',
    ],
  },
];

export default function WhatsNew() {
  return (
    <AppShell active="Pembaruan">
      <div className="content">
        <PageHeader
          eyebrow="PRODUCT UPDATES"
          title="What's New"
          description="Catatan perubahan produk LokaSponsor."
        />
        {updates.map((update) => (
          <article className="card changelog-entry" key={update.version}>
            <div className="eyebrow">
              VERSI {update.version} · {update.date}
            </div>
            <h2>{update.title}</h2>
            <ul>
              {update.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
