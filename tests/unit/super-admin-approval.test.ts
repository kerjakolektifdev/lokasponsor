import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';

const {
  consumeRateLimitMock,
  createAdminClientMock,
  getAdminContextMock,
  getAuthenticatedContextMock,
} = vi.hoisted(() => ({
  consumeRateLimitMock: vi.fn(),
  createAdminClientMock: vi.fn(),
  getAdminContextMock: vi.fn(),
  getAuthenticatedContextMock: vi.fn(),
}));

vi.mock('@/lib/security/rate-limit', () => ({ consumeRateLimit: consumeRateLimitMock }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: createAdminClientMock }));
vi.mock('@/features/admin/services/admin-context', () => ({ getAdminContext: getAdminContextMock }));
vi.mock('@/lib/supabase/auth-context', () => ({ getAuthenticatedContext: getAuthenticatedContextMock }));

import { NextRequest } from 'next/server';
import { POST } from '@/app/api/admin/users/[id]/super-admin/confirm/route';
import { hashOtpCode } from '@/lib/auth/email-otp';

const actorId = '11111111-1111-4111-8111-111111111111';
const targetId = '22222222-2222-4222-8222-222222222222';
const challengeId = '33333333-3333-4333-8333-333333333333';
const sessionId = 'session-123';
const secret = 'test-secret-for-otp-hashing';

function createRequest(code: string) {
  return new NextRequest(`http://localhost/api/admin/users/${targetId}/super-admin/confirm`, {
    method: 'POST',
    headers: { origin: 'http://localhost', 'content-type': 'application/json' },
    body: JSON.stringify({ challengeId, code, reason: 'Approved for platform operations' }),
  });
}

describe('Super Admin promotion approval', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.OTP_HASH_SALT = secret;
    getAdminContextMock.mockResolvedValue({ userId: actorId, adminId: 'admin-1' });
    const payload = Buffer.from(JSON.stringify({ session_id: sessionId })).toString('base64url');
    getAuthenticatedContextMock.mockResolvedValue({
      user: { id: actorId },
      supabase: { auth: { getSession: async () => ({ data: { session: { access_token: `x.${payload}.x` } } }) } },
    });
    consumeRateLimitMock.mockResolvedValue({ allowed: true });
  });

  it('does not change roles when the central approval OTP is incorrect', async () => {
    const sessionHash = createHash('sha256').update(sessionId).digest('hex');
    const contextHash = createHash('sha256').update(`${actorId}:${targetId}:${sessionHash}`).digest('hex');
    const fromMock = vi.fn((table: string) => {
      if (table !== 'super_admin_approval_challenges') throw new Error(`Unexpected table: ${table}`);
      const builder = {
        select: () => builder,
        eq: () => builder,
        maybeSingle: async () => ({
          data: {
            id: challengeId,
            actor_id: actorId,
            target_user_id: targetId,
            session_hash: contextHash,
            code_hash: hashOtpCode('123456', contextHash),
            attempts: 0,
            expires_at: new Date(Date.now() + 60_000).toISOString(),
            consumed_at: null,
          },
        }),
        update: vi.fn(() => ({ eq: async () => ({ error: null }) })),
      };
      return builder;
    });
    createAdminClientMock.mockReturnValue({ from: fromMock });

    const response = await POST(createRequest('654321'), { params: Promise.resolve({ id: targetId }) });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: { code: 'OTP_INVALID' } });
    expect(fromMock).toHaveBeenCalledTimes(2);
    expect(fromMock).toHaveBeenCalledWith('super_admin_approval_challenges');
  });

  it('grants Super Admin only after the matching OTP is confirmed', async () => {
    const sessionHash = createHash('sha256').update(sessionId).digest('hex');
    const contextHash = createHash('sha256').update(`${actorId}:${targetId}:${sessionHash}`).digest('hex');
    const challenge = {
      id: challengeId,
      actor_id: actorId,
      target_user_id: targetId,
      session_hash: contextHash,
      code_hash: hashOtpCode('123456', contextHash),
      attempts: 0,
      expires_at: new Date(Date.now() + 60_000).toISOString(),
      consumed_at: null,
    };
    const insertedAdmin = vi.fn().mockResolvedValue({ error: null });
    const updatedChallenge = vi.fn(() => {
      const builder = {
        eq: () => builder,
        is: () => builder,
        select: () => builder,
        maybeSingle: async () => ({ data: { id: challengeId }, error: null }),
      };
      return builder;
    });
    const fromMock = vi.fn((table: string) => {
      if (table === 'super_admin_approval_challenges') {
        const builder = {
          select: () => builder,
          eq: () => builder,
          maybeSingle: async () => ({ data: challenge, error: null }),
          update: updatedChallenge,
        };
        return builder;
      }
      if (table === 'profiles') {
        const builder = {
          select: () => builder,
          eq: () => builder,
          maybeSingle: async () => ({ data: { user_id: targetId }, error: null }),
          update: () => ({ eq: async () => ({ error: null }) }),
        };
        return builder;
      }
      if (table === 'admin_users') {
        const builder = {
          select: () => builder,
          eq: () => builder,
          maybeSingle: async () => ({ data: null, error: null }),
          insert: insertedAdmin,
        };
        return builder;
      }
      if (table === 'audit_logs') return { insert: async () => ({ error: null }) };
      throw new Error(`Unexpected table: ${table}`);
    });
    createAdminClientMock.mockReturnValue({ from: fromMock });

    const response = await POST(createRequest('123456'), { params: Promise.resolve({ id: targetId }) });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: { userId: targetId, adminRole: 'super_admin' },
    });
    expect(insertedAdmin).toHaveBeenCalledWith({
      user_id: targetId,
      admin_role: 'super_admin',
      is_active: true,
      require_2fa: true,
    });
  });
});
