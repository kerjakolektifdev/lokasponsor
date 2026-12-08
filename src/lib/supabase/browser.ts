'use client';
import { createBrowserClient } from '@supabase/ssr';
import { getPublicSupabaseConfig } from '@/lib/supabase/public-config';

export function createClient() {
  const { url, publishableKey } = getPublicSupabaseConfig();
  return createBrowserClient(url, publishableKey, {
    cookieOptions: {
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    },
  });
}
