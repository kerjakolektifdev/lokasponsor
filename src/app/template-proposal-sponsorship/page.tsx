import type { Metadata } from 'next';
import { SeoArticle } from '@/components/marketing/SeoArticle';

export const metadata: Metadata = {
  title: 'Template Proposal Sponsorship untuk Event dan Komunitas',
  description:
    'Gunakan struktur template proposal sponsorship untuk event, komunitas, kreator, dan organisasi agar penawaran lebih profesional.',
  alternates: { canonical: '/template-proposal-sponsorship' },
};

export default function Page() {
  return (
    <SeoArticle
      eyebrow="Template Proposal"
      title="Template Proposal Sponsorship untuk Event dan Komunitas"
      intro="Template yang baik memberi struktur tanpa membuat proposal terasa generik. Gunakan bagian berikut sebagai kerangka, lalu sesuaikan detailnya berdasarkan kegiatan dan brand tujuan."
      sections={[
        {
          heading: '1. Sampul dan ringkasan eksekutif',
          paragraphs: [
            'Gunakan judul kegiatan, nama organisasi, tanggal, dan logo secara konsisten. Pada ringkasan eksekutif, jelaskan kegiatan dalam dua hingga tiga paragraf: apa yang akan diselenggarakan, siapa audiensnya, dan jenis kerja sama yang dibutuhkan.',
          ],
        },
        {
          heading: '2. Latar belakang dan tujuan',
          paragraphs: [
            'Jelaskan latar belakang kegiatan dan tujuan yang dapat diukur. Sebutkan masalah yang ingin diselesaikan, nilai yang diberikan kepada komunitas, serta hasil yang diharapkan dari kegiatan.',
            'Tujuan yang baik harus spesifik. Contohnya, meningkatkan jumlah peserta dari komunitas tertentu, memperkenalkan program baru, atau membangun engagement melalui aktivitas langsung.',
          ],
        },
        {
          heading: '3. Profil audiens',
          paragraphs: [
            'Masukkan usia, lokasi, profesi, minat, kebiasaan penggunaan media, dan ukuran audiens. Jika data belum tersedia, gunakan data yang benar-benar diketahui dan tandai perkiraan secara transparan.',
          ],
          bullets: [
            'Jumlah peserta atau pengunjung',
            'Demografi audiens',
            'Wilayah jangkauan',
            'Kanal komunikasi utama',
            'Tingkat engagement yang pernah dicapai',
          ],
        },
        {
          heading: '4. Rencana aktivasi sponsorship',
          paragraphs: [
            'Tulis bagaimana brand akan hadir dalam kegiatan. Jelaskan penempatan logo, penggunaan media sosial, booth, sampling, pembicara, konten, atau aktivitas lain yang relevan.',
            'Pastikan setiap aktivasi memiliki deskripsi, lokasi, waktu, jumlah eksposur, dan tanggung jawab pelaksana. Ini membantu brand memahami apa yang mereka terima dan apa yang perlu disiapkan.',
          ],
        },
        {
          heading: '5. Paket, anggaran, dan kebutuhan',
          paragraphs: [
            'Susun paket dari yang paling sederhana hingga paling lengkap. Setiap paket perlu memuat nilai dukungan, manfaat utama, dan batasan. Tambahkan rincian anggaran agar keputusan sponsor dapat dinilai secara transparan.',
            'Jika tersedia opsi dukungan dalam bentuk produk, fasilitas, media, atau jasa, jelaskan nilai estimasinya dengan dasar yang wajar. Jangan mencampurkan manfaat yang belum pasti dalam paket.',
          ],
        },
        {
          heading: '6. Evaluasi dan penutup',
          paragraphs: [
            'Tetapkan indikator yang akan dilaporkan setelah kegiatan, seperti jumlah peserta, reach, engagement, lead, atau dokumentasi aktivasi. Jelaskan kapan laporan akan diberikan.',
            'Akiri dengan ringkasan manfaat, nama PIC, kontak, dan langkah berikutnya. Gunakan bahasa singkat dan hindari menambahkan terlalu banyak klaim tanpa bukti.',
          ],
        },
      ]}
      relatedLinks={[
        { href: '/cara-membuat-proposal-sponsorship', label: 'Cara membuat proposal sponsorship' },
        { href: '/media-kit-sponsorship', label: 'Panduan media kit sponsorship' },
        { href: '/cara-mencari-brand-sponsor', label: 'Cara mencari brand sponsor' },
      ]}
    />
  );
}
