import { z } from 'zod';
import { getSupabaseKeyRole } from '@/lib/supabase/key-role';

const publicSupabaseConfigSchema = z.object({
  url: z.string().url().refine((value) => ['http:', 'https:'].includes(new URL(value).protocol)),
  publishableKey: z.string().refine((value) => getSupabaseKeyRole(value) === 'anon'),
});

export function getPublicSupabaseConfig() {
  const result = publicSupabaseConfigSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!result.success) {
    throw new Error(
      'Set a valid NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local.',
    );
  }

  return result.data;
}
