import 'server-only';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { getServerSupabaseConfig } from '@/lib/supabase/server-config';

export function createAdminClient() {
  const { url, secretKey } = getServerSupabaseConfig();
  return createSupabaseClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
