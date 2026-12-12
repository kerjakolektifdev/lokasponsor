import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!baseUrl) return [];

  const entries = [
    { path: '/', changeFrequency: 'weekly' as const, priority: 1 },
    {
      path: '/cara-membuat-proposal-sponsorship',
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      path: '/template-proposal-sponsorship',
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      path: '/cara-mencari-brand-sponsor',
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      path: '/cara-mengirim-pitch-sponsorship',
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      path: '/media-kit-sponsorship',
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    { path: '/tentang-lokasponsor', changeFrequency: 'monthly' as const, priority: 0.7 },
    { path: '/faq', changeFrequency: 'monthly' as const, priority: 0.7 },
    { path: '/privacy', changeFrequency: 'yearly' as const, priority: 0.3 },
    { path: '/terms', changeFrequency: 'yearly' as const, priority: 0.3 },
  ];

  return entries.map(({ path, changeFrequency, priority }) => ({
    url: new URL(path, baseUrl).toString(),
    lastModified: new Date(),
    changeFrequency,
    priority,
  }));
}
