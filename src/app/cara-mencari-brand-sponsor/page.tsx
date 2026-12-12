import type { Metadata } from 'next';
import { SeoArticle } from '@/components/marketing/SeoArticle';

export const metadata: Metadata = {
  title: 'Cara Mencari Brand Sponsor yang Relevan',
  description:
    'Pelajari cara menyusun daftar brand sponsor berdasarkan audiens, kategori industri, tujuan pemasaran, dan relevansi kegiatan.',
  alternates: { canonical: '/cara-mencari-brand-sponsor' },
};

export default function Page() {
  return (
    <SeoArticle
      eyebrow="Strategi Pencarian Sponsor"
      title="Cara Mencari Brand Sponsor yang Relevan"
      intro="Pencarian sponsor lebih efektif jika dimulai dari kecocokan, bukan dari daftar perusahaan terbesar. Brand yang relevan memiliki alasan jelas untuk berinvestasi pada audiens dan kegiatan Anda."
      sections={[
        {
          heading: 'Pahami audiens kegiatan',
          paragraphs: [
            'Catat demografi, minat, lokasi, kebiasaan konsumsi, dan kebutuhan audiens. Data ini menjadi dasar untuk menentukan kategori brand yang kemungkinan memiliki kepentingan terhadap komunitas Anda.',
            'Gunakan data nyata dari peserta sebelumnya, survei, kanal media sosial, atau insight komunitas. Semakin spesifik profil audiens, semakin mudah menjelaskan nilai yang dapat diberikan kepada brand.',
          ],
        },
        {
          heading: 'Buat daftar kategori brand',
          paragraphs: [
            'Kelompokkan calon sponsor berdasarkan kebutuhan audiens dan jenis kegiatan. Event olahraga dapat relevan bagi produk nutrisi, apparel, layanan kesehatan, atau teknologi wearable. Event kreatif mungkin relevan bagi alat kreatif, fashion, media, atau layanan keuangan.',
            'Hindari hanya mengejar brand yang terkenal. Perusahaan lokal, bisnis rumahan, startup, dan brand niche sering memiliki target pasar yang lebih dekat dengan komunitas kegiatan.',
          ],
          bullets: [
            'Brand yang digunakan audiens',
            'Brand yang ingin menjangkau audiens',
            'Brand dengan program komunitas',
            'Brand yang memiliki produk atau jasa relevan',
            'Brand lokal dengan target wilayah sama',
          ],
        },
        {
          heading: 'Verifikasi kebutuhan dan aktivitas brand',
          paragraphs: [
            'Baca situs resmi, kampanye terkini, laporan kegiatan, media sosial, dan kerjasama sebelumnya. Cari tanda bahwa brand sedang menargetkan audiens, wilayah, atau tema yang sesuai.',
            'Catat siapa pengambil keputusan atau tim yang mengelola partnership, marketing, community, atau CSR. Pastikan kontak berasal dari sumber resmi agar pendekatan tidak salah sasaran.',
          ],
        },
        {
          heading: 'Prioritaskan kandidat',
          paragraphs: [
            'Buat skor sederhana berdasarkan relevansi audiens, kemampuan membayar, kesesuaian nilai, kemungkinan akses kontak, dan hubungan sebelumnya. Prioritaskan brand yang memiliki kombinasi relevansi tinggi dan peluang pendekatan realistis.',
            'Susun daftar utama dan daftar cadangan. Jangan menghabiskan seluruh waktu pada satu brand besar karena proses keputusan dapat berlangsung lama.',
          ],
        },
        {
          heading: 'Siapkan pendekatan yang spesifik',
          paragraphs: [
            'Untuk setiap brand, tuliskan satu alasan kerja sama yang jelas. Jelaskan audiens, aktivitas yang ditawarkan, dan manfaat yang relevan tanpa mengirim proposal panjang pada tahap awal.',
            'Catat status setiap prospek: belum dihubungi, sudah dikirim, menunggu respons, dijadwalkan diskusi, ditolak, atau disetujui. Pipeline yang terstruktur membantu tim melakukan follow-up pada waktu yang tepat.',
          ],
        },
      ]}
      relatedLinks={[
        { href: '/cara-mengirim-pitch-sponsorship', label: 'Cara mengirim pitch sponsorship' },
        { href: '/cara-membuat-proposal-sponsorship', label: 'Cara membuat proposal sponsorship' },
        { href: '/media-kit-sponsorship', label: 'Panduan media kit sponsorship' },
      ]}
    />
  );
}
