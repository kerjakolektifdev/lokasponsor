import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { isMaintenanceMode } from '@/lib/maintenance-mode';
import './globals.css';
import './responsive.css';
import './seo.css';

const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'LokaSponsor — Sponsor lokal, deal nyata.', template: '%s | LokaSponsor' },
  description:
    'Buat proposal sponsorship profesional, temukan brand yang cocok, dan pantau setiap pitch sampai deal.',
  applicationName: 'LokaSponsor',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/brand/icon-biru-512.png', apple: '/brand/icon-biru-512.png' },
  openGraph: {
    title: 'LokaSponsor',
    description: 'Sponsor lokal, deal nyata.',
    type: 'website',
    siteName: 'LokaSponsor',
    images: [
      {
        url: '/og/lokasponsor.svg',
        width: 1200,
        height: 630,
        alt: 'LokaSponsor — Sponsor lokal, deal nyata.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LokaSponsor',
    description: 'Sponsor lokal, deal nyata.',
    images: ['/og/lokasponsor.svg'],
  },
  robots: isMaintenanceMode() ? { index: false, follow: false } : undefined,
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
