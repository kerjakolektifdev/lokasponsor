import type { NextConfig } from 'next';
import { resolvePublicAppUrl } from './src/lib/app-url';

const publicAppUrl = resolvePublicAppUrl(process.env);
const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1', '*.trycloudflare.com'],
  ...(publicAppUrl ? { env: { NEXT_PUBLIC_APP_URL: publicAppUrl } } : {}),
  experimental: { optimizePackageImports: ['lucide-react', 'recharts'] },
  images: { remotePatterns: [] },
};

export default config;
