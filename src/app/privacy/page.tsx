import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description: 'Cara LokaSponsor mengelola dan melindungi data pengguna serta workspace.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <main className="content">
      <article className="card">
        <Link href="/register" className="text-link">Kembali ke pendaftaran</Link>
        <p className="eyebrow">KEBIJAKAN PRIVASI · VERSI 1.0</p>
        <h1>Kebijakan Privasi LokaSponsor</h1>
        <p className="sub">Kebijakan ini menjelaskan data yang diperlukan untuk menyediakan dan mengamankan workspace LokaSponsor.</p>

        <h2>Data yang diproses</h2>
        <p>Data mencakup nama, email, detail organisasi, keanggotaan workspace, dan konten yang Anda buat seperti proposal, brand, pitch, serta dokumen. Untuk keamanan dan operasi, layanan juga dapat memproses catatan sesi, waktu aktivitas, log audit, serta data teknis terbatas.</p>

        <h2>Tujuan pemrosesan</h2>
        <p>Data digunakan untuk membuat akun dan workspace, menyediakan fitur aplikasi, mengelola paket dan batas penggunaan, mengirim email autentikasi jika dikonfigurasi, melindungi layanan, serta menanggapi permintaan dukungan atau kewajiban hukum.</p>

        <h2>Penyimpanan dan pihak pemroses</h2>
        <p>Autentikasi dan data aplikasi disimpan pada infrastruktur Supabase yang dikonfigurasi oleh operator LokaSponsor. Integrasi email, pembayaran, analitik, atau penyimpanan lain hanya memproses data yang diperlukan ketika integrasi tersebut diaktifkan. Data workspace dibatasi berdasarkan keanggotaan dan kebijakan akses database.</p>

        <h2>Retensi dan hak pengguna</h2>
        <p>Data disimpan selama diperlukan untuk menyediakan layanan, memenuhi kewajiban, menjaga keamanan, atau menyelesaikan sengketa. Anda dapat meminta salinan data atau penghapusan melalui fitur permintaan akun yang tersedia; beberapa catatan dapat dipertahankan ketika diperlukan untuk keamanan, audit, atau kewajiban hukum.</p>

        <h2>Keamanan dan perubahan</h2>
        <p>Kami menerapkan kontrol akses dan perlindungan teknis yang sesuai, tetapi tidak ada layanan daring yang dapat menjamin keamanan mutlak. Jika kebijakan berubah, versi terbaru akan ditampilkan di halaman ini dan versi yang disetujui saat pendaftaran dicatat pada akun.</p>

      </article>
    </main>
  );
}
