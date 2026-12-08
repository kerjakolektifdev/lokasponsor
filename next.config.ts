import type { NextConfig } from 'next';
// On Netlify, fall back to the site's primary URL (custom domain when configured).
if (!process.env.NEXT_PUBLIC_APP_URL?.trim() && process.env.NETLIFY === 'true' && process.env.URL) {
  process.env.NEXT_PUBLIC_APP_URL = process.env.URL;
}
const config: NextConfig = { poweredByHeader:false, reactStrictMode:true, allowedDevOrigins:['127.0.0.1','*.trycloudflare.com'], experimental:{ optimizePackageImports:['lucide-react','recharts'] }, images:{remotePatterns:[]} };
export default config;
