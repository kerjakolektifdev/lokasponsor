import type { MetadataRoute } from 'next';
import { brandPalette } from '@/config/design-tokens';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LokaSponsor',
    short_name: 'LokaSponsor',
    description: 'Sponsor lokal, deal nyata.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: brandPalette.background,
    theme_color: brandPalette.primary,
    icons: [
      {
        src: '/brand/icon-biru-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
