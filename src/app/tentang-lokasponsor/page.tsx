import type { Metadata } from 'next';
import { SeoArticle } from '@/components/marketing/SeoArticle';

export const metadata: Metadata = {
  title: 'Tentang LokaSponsor',
  description:
    'Kenali LokaSponsor, platform untuk mengelola proposal sponsorship, pencarian brand, pitch, dan pipeline kerja sama.',
  alternates: { canonical: '/tentang-lokasponsor' },
};

export default function Page() {
  return (
    <SeoArticle
      eyebrow="Tentang Kami"
      title="Tentang LokaSponsor"
      intro="LokaSponsor membantu penyelenggara event, komunitas, kreator, dan organisasi mengelola proses sponsorship dari pencarian brand hingga tindak lanjut kerja sama."
      sections={[
        {
          heading: 'Mengapa LokaSponsor dibangun',
          paragraphs: [
            'Proses sponsorship sering tersebar di spreadsheet, pesan pribadi, email, dan catatan berbeda. Informasi tentang brand, proposal, status pitch, dan follow-up dapat sulit dilacak ketika jumlah peluang bertambah.',
            'LokaSponsor dirancang sebagai workspace yang membantu tim menyimpan informasi penting, membangun proposal, mengelola pipeline, dan melihat progres kerja sama dengan lebih terstruktur.',
          ],
        },
        {
          heading: 'Apa yang dapat dikelola',
          paragraphs: [
            'Pengguna dapat membuat proposal, menyusun media kit, mencatat brand dan kontak, mengelola pitch, serta memantau status kerja sama. Alur tersebut membantu tim menjaga konsistensi dari tahap awal hingga deal.',
          ],
          bullets: [
            'Proposal sponsorship',
            'Media kit publik',
            'Daftar brand dan kontak',
            'Pitch dan tindak lanjut',
            'Pipeline kerja sama',
            'Dokumen dan riwayat aktivitas',
          ],
        },
        {
          heading: 'Dibuat untuk tim sponsorship',
          paragraphs: [
            'LokaSponsor dapat digunakan oleh organizer event, komunitas kampus, organisasi, kreator, dan tim yang membutuhkan proses sponsorship lebih rapi. Fitur dan akses dapat disesuaikan dengan kebutuhan workspace.',
            'Platform membantu proses kerja, tetapi keputusan sponsorship tetap ditentukan oleh organisasi dan brand. Rekomendasi atau data yang tersedia tidak menjamin keberhasilan kerja sama.',
          ],
        },
        {
          heading: 'Prinsip penggunaan',
          paragraphs: [
            'LokaSponsor mendorong pendekatan yang transparan dan berbasis data. Informasi audiens, hasil kegiatan, dan manfaat sponsorship sebaiknya selalu akurat serta dapat diverifikasi.',
            'Pengguna bertanggung jawab atas konten yang dibuat, izin penggunaan materi, komunikasi dengan brand, dan kepatuhan terhadap peraturan yang berlaku.',
          ],
        },
      ]}
      relatedLinks={[
        { href: '/cara-membuat-proposal-sponsorship', label: 'Panduan proposal sponsorship' },
        { href: '/media-kit-sponsorship', label: 'Panduan media kit sponsorship' },
        { href: '/faq', label: 'Pertanyaan yang sering ditanyakan' },
      ]}
    />
  );
}
