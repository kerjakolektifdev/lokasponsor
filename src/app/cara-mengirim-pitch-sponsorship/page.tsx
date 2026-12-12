import type { Metadata } from 'next';
import { SeoArticle } from '@/components/marketing/SeoArticle';

export const metadata: Metadata = {
  title: 'Cara Mengirim Pitch Sponsorship yang Dapat Dibalas',
  description:
    'Panduan menyusun pesan pitch sponsorship singkat, relevan, personal, dan dilengkapi langkah follow-up yang profesional.',
  alternates: { canonical: '/cara-mengirim-pitch-sponsorship' },
};

export default function Page() {
  return (
    <SeoArticle
      eyebrow="Panduan Pitch"
      title="Cara Mengirim Pitch Sponsorship yang Dapat Dibalas"
      intro="Pitch sponsorship yang efektif berisi alasan yang jelas, bukan pesan panjang yang hanya membahas kebutuhan penyelenggara. Pesan harus membantu brand memahami mengapa kerja sama layak dipertimbangkan."
      sections={[
        {
          heading: 'Gunakan subjek yang spesifik',
          paragraphs: [
            'Subjek email perlu menjelaskan kegiatan dan peluang kerja sama tanpa terdengar seperti spam. Sebutkan nama kegiatan, audiens utama, atau tema yang relevan dengan brand.',
            'Contoh yang lebih baik adalah “Peluang kolaborasi Festival X dengan komunitas kreator kota” daripada “Proposal sponsorship untuk brand Anda”.',
          ],
        },
        {
          heading: 'Mulai dengan konteks yang personal',
          paragraphs: [
            'Tunjukkan bahwa Anda mengetahui brand dan aktivitasnya. Sebutkan produk, kampanye, atau komunitas yang relevan, lalu hubungkan dengan audiens kegiatan Anda.',
            'Hindari kalimat umum seperti “Kami percaya brand Anda adalah pilihan terbaik”. Gunakan fakta yang dapat diperiksa dan jelaskan relevansi secara ringkas.',
          ],
        },
        {
          heading: 'Tulis nilai kerja sama dalam tiga poin',
          paragraphs: [
            'Jelaskan siapa audiens kegiatan, apa yang akan dilakukan brand, dan apa manfaat yang dapat diterima. Batasi bagian ini agar penerima dapat memahami tawaran dalam waktu singkat.',
          ],
          bullets: [
            'Profil audiens dan jangkauan',
            'Aktivasi atau manfaat utama',
            'Kebutuhan dukungan yang jelas',
            'Langkah berikutnya yang mudah dilakukan',
          ],
        },
        {
          heading: 'Lampirkan proposal dengan rapi',
          paragraphs: [
            'Gunakan dokumen yang ringkas, mudah dibaca, dan dapat dibuka di perangkat apa pun. Pastikan nama file profesional, tautan bekerja, dan tidak ada informasi pribadi atau data yang tidak relevan.',
            'Jika proposal cukup panjang, berikan ringkasan satu halaman di pesan. Penerima dapat memahami inti tawaran sebelum membuka dokumen lengkap.',
          ],
        },
        {
          heading: 'Tentukan follow-up',
          paragraphs: [
            'Setelah mengirim pesan, catat tanggal dan waktu. Follow-up pertama dapat dilakukan setelah tiga hingga tujuh hari kerja, tergantung konteks dan tenggat kegiatan.',
            'Pesan tindak lanjut sebaiknya singkat dan memberi nilai tambahan, misalnya data audiens baru, perubahan paket, atau opsi jadwal diskusi. Jangan mengirim pesan berulang tanpa informasi baru.',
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
