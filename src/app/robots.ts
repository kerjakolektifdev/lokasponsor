import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/dashboard/',
          '/api/',
          '/settings/',
          '/account-suspended/',
          '/maintenance/',
          '/login/',
          '/register/',
          '/forgot-password/',
          '/reset-password/',
          '/accept-invite/',
          '/room/',
          '/verify/',
        ],
      },
    ],
    ...(baseUrl ? { sitemap: new URL('/sitemap.xml', baseUrl).toString() } : {}),
  };
}
