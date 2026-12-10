'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Headset, Send, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser';
import { mergeSupportMessages, type SupportMessage } from '@/features/support/messages';

type Conversation = { id: string; subject: string };

export function SupportWidget() {
  const [open, setOpen] = useState(false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [body, setBody] = useState('');
  const [notice, setNotice] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open || !conversation) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`customer-support:${conversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'support_messages',
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          const message = payload.new as SupportMessage;
          setMessages((current) => mergeSupportMessages(current, [message]));
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [open, conversation]);

  useEffect(() => {
    if (!open) return;
    let active = true;

    async function loadConversation() {
      try {
        const response = await fetch('/api/support/conversations', { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? 'Percakapan tidak dapat dimuat.');

        let current = result.data?.conversations?.[0] as Conversation | undefined;
        if (!current && !result.data?.migrationRequired) {
          const createdResponse = await fetch('/api/support/conversations', { method: 'POST' });
          const createdResult = await createdResponse.json();
          if (!createdResponse.ok) {
            throw new Error(createdResult.error ?? 'Percakapan baru tidak dapat dibuat.');
          }
          current = createdResult.data;
        }

        if (!active) return;
        if (!current) {
          setNotice('Live chat belum tersedia. Silakan coba kembali nanti.');
          return;
        }

        setConversation(current);
        const messagesResponse = await fetch(
          `/api/support/messages?conversationId=${encodeURIComponent(current.id)}`,
          { cache: 'no-store' },
        );
        const messagesResult = await messagesResponse.json();
        if (!messagesResponse.ok) {
          throw new Error(messagesResult.error ?? 'Riwayat pesan tidak dapat dimuat.');
        }
        if (active) {
          setMessages((existing) => mergeSupportMessages(existing, messagesResult.data ?? []));
          setNotice('');
        }
      } catch {
        if (active) setNotice('Live chat belum dapat dimuat. Silakan coba kembali.');
      }
    }

    void loadConversation();
    return () => {
      active = false;
    };
  }, [open]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const message = body.trim();
    if (!conversation || !message || sending) return;

    setSending(true);
    setNotice('');
    try {
      const response = await fetch('/api/support/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ conversationId: conversation.id, message }),
      });
      const result = await response.json();
      if (result.data) {
        setMessages((current) => mergeSupportMessages(current, [result.data]));
        setBody('');
      }
      if (result.autoReply) {
        setMessages((current) => mergeSupportMessages(current, [result.autoReply]));
      }
      if (!response.ok) {
        setNotice(result.error ?? 'Pesan belum dapat diproses. Silakan coba kembali.');
      }
    } catch {
      setNotice('Pesan belum dapat dikirim. Periksa koneksi lalu coba kembali.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {open ? (
        <section className="support-widget" aria-label="Live support">
          <header>
            <div>
              <b>Dukungan LokaSponsor</b>
              <small>Tim support akan membalas di sini</small>
            </div>
            <button type="button" aria-label="Tutup chat" onClick={() => setOpen(false)}>
              <X size={17} />
            </button>
          </header>
          <div className="support-widget-messages" role="log" aria-live="polite">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`widget-message ${message.sender_type === 'customer' ? 'mine' : ''}`}
              >
                <small>
                  {message.sender_type === 'customer' ? 'Anda' : 'Tim LokaSponsor'}
                </small>
                <p>{message.body}</p>
              </div>
            ))}
          </div>
          {notice && <p className="form-error" role="alert">{notice}</p>}
          <form onSubmit={send}>
            <input
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Tulis pesan..."
              aria-label="Pesan"
              maxLength={10000}
            />
            <button type="submit" aria-label="Kirim pesan" disabled={!body.trim() || sending}>
              <Send size={16} />
            </button>
          </form>
        </section>
      ) : (
        <button
          type="button"
          className="support-fab"
          aria-label="Buka live support"
          onClick={() => setOpen(true)}
        >
          <Headset size={20} />
        </button>
      )}
    </>
  );
}
