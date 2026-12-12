import 'server-only';
import { createClient } from './server';

export async function getAuthenticatedContext() {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return null;

  return { supabase, user, assurance: null };
}