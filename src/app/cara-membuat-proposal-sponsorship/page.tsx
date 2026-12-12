import type { Metadata } from 'next';
import { SeoArticle } from '@/components/marketing/SeoArticle';

export const metadata: Metadata = {
  title: 'Cara Membuat Proposal Sponsorship yang Menarik',
  description:
    'Panduan membuat proposal sponsorship dengan profil event, target audiens, paket benefit, anggaran, dan call to action yang jelas.',
  alternates: { canonical: '/cara-membuat-proposal-sponsorship' },
};

export default function Page() {
  return (
    <SeoArticle
      eyebrow="Panduan Sponsorship"
      title="Cara Membuat Proposal Sponsorship yang Menarik"
      intro="Proposal sponsorship yang baik tidak hanya menjelaskan kegiatan. Proposal harus membantu brand memahami audiens, nilai kerja sama, manfaat yang ditawarkan, dan langkah berikutnya."
      sections={[
        {
          heading: 'Mulai dari tujuan dan profil kegiatan',
          paragraphs: [
            'Tuliskan nama kegiatan, tujuan, tanggal, lokasi, format, dan pihak yang menyelenggarakan. Jelaskan masalah atau peluang yang ingin dijawab kegiatan agar brand dapat melihat relevansi proposal dengan sasaran pemasaran mereka.',
            'Tambahkan data yang dapat diverifikasi seperti jumlah peserta, karakter audiens, wilayah jangkauan, kanal promosi, dan pengalaman kegiatan sebelumnya. Hindari angka yang tidak memiliki sumber atau estimasi yang terlalu optimistis.',
          ],
        },
        {
          heading: 'Identifikasi kebutuhan brand',
          paragraphs: [
            'Sebelum membuat proposal, pelajari bisnis, target pasar, produk, dan komunikasi brand. Sesuaikan manfaat sponsorship dengan kebutuhan mereka, misalnya awareness, akuisisi pelanggan, community engagement, atau penempatan produk.',
            'Gunakan bahasa yang menunjukkan bahwa proposal dibuat khusus untuk brand tersebut. Proposal umum yang dikirim ke banyak perusahaan biasanya lebih sulit menghasilkan respons.',
          ],
          bullets: [
            'Rangkuman profil brand dan target audiens',
            'Tujuan kerja sama yang relevan',
            'Kebutuhan dukungan yang jelas',
            'Alasan mengapa kegiatan cocok untuk brand',
          ],
        },
        {
          heading: 'Susun paket sponsorship yang mudah dipahami',
          paragraphs: [
            'Buat paket dengan nama, nilai dukungan, manfaat, dan batasan yang jelas. Pisahkan manfaat utama dari opsi tambahan agar brand dapat membandingkan paket tanpa kebingungan.',
            'Masukkan eksposur logo, aktivitas brand, distribusi produk, konten digital, akses audiens, dan hak penggunaan aset sesuai yang benar-benar dapat diberikan. Jangan menjanjikan deliverable yang belum dipastikan.',
          ],
        },
        {
          heading: 'Tampilkan anggaran dan dampak',
          paragraphs: [
            'Rincikan kebutuhan anggaran berdasarkan komponen kegiatan. Jelaskan bagaimana dana atau dukungan akan digunakan, lalu hubungkan setiap paket dengan manfaat yang diterima sponsor.',
            'Jika memiliki data historis, tampilkan hasil kegiatan sebelumnya secara ringkas. Gunakan metrik seperti jumlah peserta, engagement, jangkauan media, atau jumlah lead tanpa mengabaikan konteks.',
          ],
        },
        {
          heading: 'Akiri dengan call to action',
          paragraphs: [
            'Tutup proposal dengan langkah berikutnya yang spesifik: jadwalkan diskusi, pilih paket, atau bahas penyesuaian kebutuhan. Sertakan nama PIC, kontak, dan tenggat respons agar proses tidak berhenti setelah proposal dikirim.',
            'Setelah proposal dikirim, catat tanggal, penerima, tindak lanjut, dan status komunikasi. Proposal yang baik tetap membutuhkan follow-up yang konsisten dan profesional.',
          ],
        },
      ]}
      relatedLinks={[
        { href: '/template-proposal-sponsorship', label: 'Template proposal sponsorship' },
        { href: '/cara-mengirim-pitch-sponsorship', label: 'Cara mengirim pitch sponsorship' },
        { href: '/cara-mencari-brand-sponsor', label: 'Cara mencari brand sponsor' },
      ]}
    />
  );
}
