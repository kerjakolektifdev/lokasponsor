import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClientMock, state } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  state: {
    previousMessages: [] as { id: string }[],
    inserts: [] as { sender_type: string; body: string }[],
  },
}));

vi.mock('@/lib/supabase/server', () => ({ createClient: createClientMock }));
vi.mock('server-only', () => ({}));

import { POST } from '@/app/api/support/messages/route';

function createSupabaseMock() {
  let insertedMessageId = 0;
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'customer-1' } }, error: null }),
      mfa: {
        getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
          data: { currentLevel: 'aal1', nextLevel: 'aal1' },
          error: null,
        }),
      },
    },
    from: vi.fn((table: string) => {
      if (table === 'support_conversations') {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({ maybeSingle: async () => ({ data: { id: 'conversation-1' } }) }),
            }),
          }),
          update: () => ({ eq: async () => ({ error: null }) }),
        };
      }

      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              limit: async () => ({ data: state.previousMessages, error: null }),
            }),
          }),
        }),
        insert: (message: { sender_type: string; body: string }) => {
          state.inserts.push(message);
          insertedMessageId += 1;
          return {
            select: () => ({
              single: async () => ({
                data: {
                  id: `message-${insertedMessageId}`,
                  sender_type: message.sender_type,
                  body: message.body,
                  created_at: new Date(0 + insertedMessageId).toISOString(),
                },
                error: null,
              }),
            }),
          };
        },
      };
    }),
  };
}

function createRequest() {
  return new Request('http://localhost/api/support/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ conversationId: 'conversation-1', message: 'Saya perlu bantuan.' }),
  });
}

describe('support message auto-reply', () => {
  beforeEach(() => {
    state.previousMessages = [];
    state.inserts = [];
    createClientMock.mockResolvedValue(createSupabaseMock());
  });

  it('sends one acknowledgement with the first customer message', async () => {
    const response = await POST(createRequest());
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(state.inserts.map((message) => message.sender_type)).toEqual(['customer', 'system']);
    expect(result.autoReply.body).toContain('2–5 menit');
  });

  it('does not send another acknowledgement after the first customer message', async () => {
    state.previousMessages = [{ id: 'earlier-message' }];

    const response = await POST(createRequest());
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(state.inserts.map((message) => message.sender_type)).toEqual(['customer']);
    expect(result.autoReply).toBeNull();
  });
});
