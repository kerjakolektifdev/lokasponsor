import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/supabase/server', () => ({ createClient: createClientMock }));

import { getAuthenticatedContext } from '../../src/lib/supabase/auth-context';

function configureAuth(
  user: { id: string } | null,
  assurance: { currentLevel: string; nextLevel: string } | null,
  assuranceError: Error | null = null,
) {
  const getAuthenticatorAssuranceLevel = vi.fn().mockResolvedValue({
    data: assurance,
    error: assuranceError,
  });
  const supabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
      mfa: { getAuthenticatorAssuranceLevel },
    },
  };
  createClientMock.mockResolvedValue(supabase);
  return { getAuthenticatorAssuranceLevel, supabase };
}

describe('getAuthenticatedContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests', async () => {
    const { getAuthenticatorAssuranceLevel } = configureAuth(null, {
      currentLevel: 'aal1',
      nextLevel: 'aal1',
    });

    await expect(getAuthenticatedContext()).resolves.toBeNull();
    expect(getAuthenticatorAssuranceLevel).not.toHaveBeenCalled();
  });

  it('rejects a session before required MFA is verified', async () => {
    configureAuth({ id: 'user-1' }, { currentLevel: 'aal1', nextLevel: 'aal2' });

    await expect(getAuthenticatedContext()).resolves.toBeNull();
  });

  it('allows a session after MFA is verified', async () => {
    const { supabase } = configureAuth({ id: 'user-1' }, { currentLevel: 'aal2', nextLevel: 'aal2' });

    await expect(getAuthenticatedContext()).resolves.toMatchObject({
      supabase,
      user: { id: 'user-1' },
      assurance: { currentLevel: 'aal2', nextLevel: 'aal2' },
    });
  });

  it('allows users who do not have MFA enrolled', async () => {
    configureAuth({ id: 'user-1' }, { currentLevel: 'aal1', nextLevel: 'aal1' });

    await expect(getAuthenticatedContext()).resolves.toMatchObject({
      user: { id: 'user-1' },
    });
  });

  it('fails closed when the assurance level cannot be verified', async () => {
    configureAuth({ id: 'user-1' }, null, new Error('assurance unavailable'));

    await expect(getAuthenticatedContext()).resolves.toBeNull();
  });
});
