import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Script from 'next/script';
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
      <head>
        <Script
          id="google-tag-manager"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-5XKMT3LL');`,
          }}
        />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-QVZJLKETMP"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-QVZJLKETMP');
          `}
        </Script>
      </head>
      <body>
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-5XKMT3LL"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
            title="Google Tag Manager"
          />
        </noscript>
        {children}
      </body>
    </html>
  );
}
