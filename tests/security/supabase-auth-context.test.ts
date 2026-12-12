import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/supabase/server', () => ({ createClient: createClientMock }));

import { getAuthenticatedContext } from '../../src/lib/supabase/auth-context';

function configureAuth(user: { id: string } | null) {
  const supabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
    },
  };
  createClientMock.mockResolvedValue(supabase);
  return { supabase };
}

describe('getAuthenticatedContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects unauthenticated requests', async () => {
    configureAuth(null);

    await expect(getAuthenticatedContext()).resolves.toBeNull();
  });

  it('allows an authenticated session', async () => {
    const { supabase } = configureAuth({ id: 'user-1' });
    await expect(getAuthenticatedContext()).resolves.toMatchObject({
      supabase,
      user: { id: 'user-1' },
    });
  });
});
