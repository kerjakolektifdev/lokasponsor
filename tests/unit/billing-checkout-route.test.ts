import { beforeEach, describe, expect, it, vi } from 'vitest';

const { consumeRateLimitMock, createAdminClientMock, getWorkspaceContextMock } = vi.hoisted(() => ({
  consumeRateLimitMock: vi.fn(),
  createAdminClientMock: vi.fn(),
  getWorkspaceContextMock: vi.fn(),
}));

vi.mock('@/lib/security/rate-limit', () => ({ consumeRateLimit: consumeRateLimitMock }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: createAdminClientMock }));
vi.mock('@/lib/supabase/workspace', () => ({ getWorkspaceContext: getWorkspaceContextMock }));

import { NextRequest } from 'next/server';
import { POST } from '@/app/api/billing/checkout/route';

function createRequest() {
  return new NextRequest('http://localhost/api/billing/checkout', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ planCode: 'pro' }),
  });
}

describe('billing checkout authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(['member', 'viewer'])('rejects %s members from initiating checkout', async (role) => {
    getWorkspaceContextMock.mockResolvedValue({
      organizationId: 'org-1',
      role,
      user: { id: 'user-1' },
    });

    const response = await POST(createRequest());

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ error: { code: 'FORBIDDEN' } });
    expect(consumeRateLimitMock).not.toHaveBeenCalled();
    expect(createAdminClientMock).not.toHaveBeenCalled();
  });
});
