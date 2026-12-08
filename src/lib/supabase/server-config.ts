import 'server-only';
import { z } from 'zod';
import { getSupabaseKeyRole } from '@/lib/supabase/key-role';

const serverSupabaseConfigSchema = z.object({
  url: z.string().url().refine((value) => ['http:', 'https:'].includes(new URL(value).protocol)),
  secretKey: z.string().refine((value) => getSupabaseKeyRole(value) === 'service_role'),
});

export function getServerSupabaseConfig() {
  const result = serverSupabaseConfigSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    secretKey: process.env.SUPABASE_SECRET_KEY,
  });

  if (!result.success) {
    throw new Error('Set SUPABASE_SECRET_KEY in .env.local to enable server-side admin operations.');
  }

  return result.data;
}
