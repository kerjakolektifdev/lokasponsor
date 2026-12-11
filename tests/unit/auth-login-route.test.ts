import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  consumeRateLimitMock,
  createClientMock,
  getLoginFingerprintsMock,
  recordFailedLoginMock,
  recordSuccessfulLoginMock,
} = vi.hoisted(() => ({
  consumeRateLimitMock: vi.fn(),
  createClientMock: vi.fn(),
  getLoginFingerprintsMock: vi.fn(),
  recordFailedLoginMock: vi.fn(),
  recordSuccessfulLoginMock: vi.fn(),
}));

vi.mock('@/lib/security/login-events', () => ({
  getLoginFingerprints: getLoginFingerprintsMock,
  recordFailedLogin: recordFailedLoginMock,
  recordSuccessfulLogin: recordSuccessfulLoginMock,
}));
vi.mock('@/lib/security/rate-limit', () => ({ consumeRateLimit: consumeRateLimitMock }));
vi.mock('@/lib/supabase/server', () => ({ createClient: createClientMock }));

import { NextRequest } from 'next/server';
import { POST } from '@/app/api/auth/login/route';

function createRequest() {
  return new NextRequest('http://localhost/api/auth/login', {
    method: 'POST',
    headers: {
      origin: 'http://localhost',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ email: 'user@example.com', password: 'valid-password' }),
  });
}

function configureClient(
  assurance: { currentLevel: string; nextLevel: string } | null,
  assuranceError: Error | null = null,
) {
  const supabase = {
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue({
        data: { user: { id: 'user-1' } },
        error: null,
      }),
      mfa: {
        getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
          data: assurance,
          error: assuranceError,
        }),
      },
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
  };
  createClientMock.mockResolvedValue(supabase);
  return supabase;
}

describe('password login route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getLoginFingerprintsMock.mockReturnValue({
      ipHash: 'ip-hash',
      deviceHash: 'device-hash',
      subjectHash: 'subject-hash',
    });
    consumeRateLimitMock.mockResolvedValue({
      allowed: true,
      remaining: 5,
      resetAt: new Date(Date.now() + 60_000).toISOString(),
      source: 'postgres',
    });
  });

  it('rate limits repeated login attempts before creating a session', async () => {
    consumeRateLimitMock.mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      resetAt: new Date(Date.now() + 60_000).toISOString(),
      source: 'postgres',
    });

    const response = await POST(createRequest());

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBeTruthy();
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it('marks MFA-pending login as incomplete', async () => {
    configureClient({ currentLevel: 'aal1', nextLevel: 'aal2' });

    const response = await POST(createRequest());

    expect(response.status).toBe(202);
    await expect(response.json()).resolves.toMatchObject({
      data: { userId: 'user-1', mfaRequired: true },
    });
  });

  it('signs out when assurance cannot be verified', async () => {
    const supabase = configureClient(null, new Error('assurance unavailable'));

    const response = await POST(createRequest());

    expect(response.status).toBe(503);
    expect(supabase.auth.signOut).toHaveBeenCalledOnce();
  });
});
