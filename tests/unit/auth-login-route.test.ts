import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  consumeRateLimitMock,
  createClientMock,
  getLoginFingerprintsMock,
  recordFailedLoginMock,
  recordSuccessfulLoginMock,
  createAdminClientMock,
} = vi.hoisted(() => ({
  consumeRateLimitMock: vi.fn(),
  createClientMock: vi.fn(),
  getLoginFingerprintsMock: vi.fn(),
  recordFailedLoginMock: vi.fn(),
  recordSuccessfulLoginMock: vi.fn(),
  createAdminClientMock: vi.fn(),
}));

vi.mock('@/lib/security/login-events', () => ({
  getLoginFingerprints: getLoginFingerprintsMock,
  recordFailedLogin: recordFailedLoginMock,
  recordSuccessfulLogin: recordSuccessfulLoginMock,
}));
vi.mock('@/lib/security/rate-limit', () => ({ consumeRateLimit: consumeRateLimitMock }));
vi.mock('@/lib/supabase/server', () => ({ createClient: createClientMock }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: createAdminClientMock }));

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

function configureClient(planCode: 'free' | 'pro' = 'free', isAdmin = false) {
  const supabase = {
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue({
        data: { user: { id: 'user-1' } },
        error: null,
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
  };
  createClientMock.mockResolvedValue(supabase);
  createAdminClientMock.mockReturnValue({
    from(table: string) {
      if (table === 'admin_users') {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: async () => ({ data: isAdmin ? { is_active: true } : null, error: null }) }),
          }),
        };
      }
      if (table === 'memberships') {
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: () => ({ maybeSingle: async () => ({
                  data: planCode === 'free' ? null : { organization_id: 'org-1', organizations: { plan_cache: planCode } },
                  error: null,
                }) }),
              }),
            }),
          }),
        };
      }
      if (table === 'subscriptions') {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: async () => ({ data: { plan_code: planCode }, error: null }) }),
          }),
        };
      }
      throw new Error(`Unexpected table ${table}`);
    },
  });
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

  it('marks paid account login as OTP pending', async () => {
    configureClient('pro');

    const response = await POST(createRequest());

    expect(response.status).toBe(202);
    await expect(response.json()).resolves.toMatchObject({
      data: { userId: 'user-1', otpRequired: true },
    });
  });

  it('allows free account login without OTP', async () => {
    configureClient('free');
    const response = await POST(createRequest());
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: { userId: 'user-1', otpRequired: false },
    });
  });
});
