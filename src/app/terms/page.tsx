import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Ketentuan Layanan',
  description: 'Ketentuan penggunaan platform LokaSponsor untuk akun dan workspace sponsorship.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <main className="content">
      <article className="card">
        <Link href="/register" className="text-link">Kembali ke pendaftaran</Link>
        <p className="eyebrow">KETENTUAN LAYANAN · VERSI 1.0</p>
        <h1>Ketentuan Layanan LokaSponsor</h1>
        <p className="sub">Ketentuan ini menjelaskan penggunaan LokaSponsor untuk mengelola aktivitas sponsorship.</p>

        <h2>Penggunaan akun dan workspace</h2>
        <p>Berikan informasi akun yang akurat, jaga kerahasiaan kredensial, dan pastikan penggunaan akun berada dalam kendali Anda. Pemilik workspace bertanggung jawab mengelola akses anggota dan konten organisasi.</p>

        <h2>Konten dan penggunaan yang diperbolehkan</h2>
        <p>Anda tetap memiliki konten yang Anda masukkan. Anda memberi izin kepada LokaSponsor untuk memproses dan menyimpan konten tersebut sejauh diperlukan untuk menjalankan fitur yang Anda gunakan. Jangan mengunggah materi yang melanggar hukum, hak pihak lain, atau keamanan layanan.</p>

        <h2>Paket dan ketersediaan</h2>
        <p>Fitur dan batas penggunaan dapat bergantung pada paket workspace. Ketersediaan integrasi pembayaran atau layanan pihak ketiga bergantung pada konfigurasi dan ketentuan penyedia terkait. LokaSponsor dapat melakukan pemeliharaan untuk menjaga keamanan dan keandalan layanan.</p>

        <h2>Keamanan dan penghentian akses</h2>
        <p>Jangan mencoba mengakses workspace atau data yang bukan hak Anda. Akses dapat dibatasi jika diperlukan untuk menangani pelanggaran, risiko keamanan, atau kewajiban hukum. Pemilik workspace dapat mengelola anggota dan mengajukan permintaan penghapusan akun melalui fitur yang tersedia.</p>

        <h2>Perubahan ketentuan</h2>
        <p>Perubahan material pada ketentuan akan disertai pembaruan versi. Pendaftaran meminta persetujuan terhadap versi yang berlaku pada saat itu. Untuk informasi pemrosesan data, baca <Link href="/privacy" className="text-link">Kebijakan Privasi</Link>.</p>
      </article>
    </main>
  );
}
