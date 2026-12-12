import type { Metadata } from 'next';
import { LandingPage } from '@/components/marketing/LandingPage';
import { MaintenancePage } from '@/components/marketing/MaintenancePage';
import { isMaintenanceMode } from '@/lib/maintenance-mode';

export const metadata: Metadata = {
  title: 'Platform Sponsorship untuk Proposal dan Pitch Brand',
  description:
    'Kelola proposal sponsorship, cari brand yang cocok, kirim pitch, dan pantau deal bersama tim dalam satu platform.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'LokaSponsor - Platform Sponsorship untuk Proposal dan Pitch Brand',
    description:
      'Kelola proposal sponsorship, cari brand yang cocok, kirim pitch, dan pantau deal bersama tim dalam satu platform.',
    url: '/',
    type: 'website',
  },
};

export default function Home() {
  if (isMaintenanceMode()) return <MaintenancePage />;
  return <LandingPage />;
}
