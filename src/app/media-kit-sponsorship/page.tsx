import type { Metadata } from 'next';
import { SeoArticle } from '@/components/marketing/SeoArticle';

export const metadata: Metadata = {
  title: 'Media Kit Sponsorship: Isi, Struktur, dan Cara Membuatnya',
  description:
    'Panduan membuat media kit sponsorship berisi profil, audiens, jangkauan, kanal, paket kerja sama, dan kontak untuk calon sponsor.',
  alternates: { canonical: '/media-kit-sponsorship' },
};

export default function Page() {
  return (
    <SeoArticle
      eyebrow="Panduan Media Kit"
      title="Media Kit Sponsorship: Isi, Struktur, dan Cara Membuatnya"
      intro="Media kit membantu calon sponsor memahami profil, audiens, dan kesempatan kerja sama tanpa harus menanyakan informasi dasar satu per satu. Media kit harus ringkas, akurat, dan mudah diperbarui."
      sections={[
        {
          heading: 'Apa yang harus ada dalam media kit',
          paragraphs: [
            'Media kit dapat berisi profil organisasi atau kreator, ringkasan kegiatan, audiens, kanal, pencapaian, paket kerja sama, dan kontak. Susun informasi berdasarkan kebutuhan calon sponsor, bukan hanya sejarah organisasi.',
          ],
          bullets: [
            'Profil singkat dan nilai utama',
            'Data audiens yang dapat diverifikasi',
            'Jangkauan kanal dan engagement',
            'Contoh aktivasi atau portofolio',
            'Paket kerja sama dan kontak',
          ],
        },
        {
          heading: 'Gunakan data audiens secara transparan',
          paragraphs: [
            'Sertakan demografi, lokasi, minat, dan jumlah audiens. Jelaskan sumber data serta periode pengumpulan agar calon sponsor dapat menilai konteksnya.',
            'Jika angka berasal dari perkiraan, nyatakan dengan jelas. Hindari mencampurkan followers, reach, impressions, peserta, dan lead karena setiap metrik memiliki makna yang berbeda.',
          ],
        },
        {
          heading: 'Tunjukkan bukti performa',
          paragraphs: [
            'Tambahkan contoh kampanye, dokumentasi kegiatan, testimoni, atau laporan hasil yang relevan. Pastikan izin penggunaan konten dan identitas pihak lain telah diperoleh.',
            'Pilih bukti yang membantu sponsor memahami dampak. Jumlah followers yang besar tidak selalu lebih penting daripada engagement, relevansi audiens, atau kualitas aktivitas.',
          ],
        },
        {
          heading: 'Jelaskan peluang kerja sama',
          paragraphs: [
            'Media kit bukan hanya profil. Jelaskan bentuk kerja sama yang tersedia, seperti exposure, aktivasi, konten, sampling, akses komunitas, atau distribusi produk.',
            'Tambahkan paket jika sudah memiliki struktur harga atau dukungan. Jika belum, berikan pilihan jenis kolaborasi dan ajak calon sponsor untuk berdiskusi.',
          ],
        },
        {
          heading: 'Perbarui dan bagikan secara aman',
          paragraphs: [
            'Tetapkan jadwal pembaruan untuk data audiens, kanal, portofolio, dan kontak. Tanggal pembaruan membantu sponsor mengetahui bahwa informasi masih relevan.',
            'Gunakan tautan publik yang mudah dibuka dan hindari menyertakan data pribadi yang tidak diperlukan. Media kit dapat dipublikasikan sebagai halaman web atau PDF sesuai kebutuhan.',
          ],
        },
      ]}
      relatedLinks={[
        { href: '/cara-mencari-brand-sponsor', label: 'Cara mencari brand sponsor' },
        { href: '/cara-membuat-proposal-sponsorship', label: 'Cara membuat proposal sponsorship' },
        { href: '/template-proposal-sponsorship', label: 'Template proposal sponsorship' },
      ]}
    />
  );
}
