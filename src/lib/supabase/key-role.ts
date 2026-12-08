export type SupabaseKeyRole = 'anon' | 'service_role' | null;

export function getSupabaseKeyRole(value: string): SupabaseKeyRole {
  if (value.startsWith('sb_publishable_')) return 'anon';
  if (value.startsWith('sb_secret_')) return 'service_role';

  const payload = value.split('.')[1];
  if (!payload) return null;

  try {
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const claims = JSON.parse(atob(padded)) as { role?: unknown };
    return claims.role === 'anon' || claims.role === 'service_role' ? claims.role : null;
  } catch {
    return null;
  }
}
