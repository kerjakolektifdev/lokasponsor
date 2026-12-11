import 'server-only';
import { createClient } from './server';

export async function getAuthenticatedContext() {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return null;

  const { data: assurance, error: assuranceError } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assuranceError || !assurance) return null;
  if (assurance.nextLevel === 'aal2' && assurance.currentLevel !== 'aal2') return null;

  return { supabase, user, assurance };
}