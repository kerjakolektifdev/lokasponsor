import type { Metadata } from 'next';
import { SeoArticle } from '@/components/marketing/SeoArticle';

export const metadata: Metadata = {
  title: 'FAQ LokaSponsor',
  description:
    'Jawaban atas pertanyaan tentang proposal sponsorship, media kit, pencarian brand, pitch, dan penggunaan LokaSponsor.',
  alternates: { canonical: '/faq' },
};

const faqs = [
  {
    question: 'Apa itu LokaSponsor?',
    answer:
      'LokaSponsor adalah platform untuk mengelola proposal sponsorship, media kit, daftar brand, pitch, dan pipeline kerja sama dalam satu workspace.',
  },
  {
    question: 'Siapa yang dapat menggunakan LokaSponsor?',
    answer:
      'LokaSponsor dapat digunakan oleh penyelenggara event, komunitas, organisasi kampus, kreator, dan tim yang membutuhkan proses sponsorship lebih terstruktur.',
  },
  {
    question: 'Apakah LokaSponsor menjamin mendapatkan sponsor?',
    answer:
      'Tidak. LokaSponsor membantu proses kerja dan pengelolaan informasi, tetapi keputusan sponsorship sepenuhnya berada pada brand dan organisasi.',
  },
  {
    question: 'Apakah proposal dapat disesuaikan?',
    answer:
      'Ya. Informasi kegiatan, audiens, paket, benefit, anggaran, dan detail lain dapat disesuaikan sebelum proposal dibagikan.',
  },
  {
    question: 'Apakah media kit dapat dipublikasikan?',
    answer:
      'Media kit yang ditetapkan sebagai publik dapat dibagikan melalui tautan khusus agar calon sponsor dapat melihat profil dan peluang kerja sama.',
  },
  {
    question: 'Bagaimana cara memulai?',
    answer:
      'Daftar akun, buat workspace, tambahkan informasi kegiatan atau organisasi, lalu mulai menyusun proposal, media kit, dan daftar brand target.',
  },
];

export default function Page() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <SeoArticle
        eyebrow="Pertanyaan Umum"
        title="FAQ LokaSponsor"
        intro="Temukan jawaban singkat tentang penggunaan platform, proposal sponsorship, media kit, dan pengelolaan pipeline kerja sama."
        sections={faqs.map(({ question, answer }) => ({
          heading: question,
          paragraphs: [answer],
        }))}
        relatedLinks={[
          { href: '/tentang-lokasponsor', label: 'Tentang LokaSponsor' },
          { href: '/cara-membuat-proposal-sponsorship', label: 'Panduan proposal sponsorship' },
          { href: '/media-kit-sponsorship', label: 'Panduan media kit sponsorship' },
        ]}
      />
    </>
  );
}
