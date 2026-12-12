import { createHmac } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { consumeRateLimit } from '@/lib/security/rate-limit';

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  category: z.string().trim().min(1).max(100),
  message: z.string().trim().min(10).max(5000),
  website: z.string().trim().max(200).optional(),
});

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  let originMatches = false;
  try {
    originMatches = Boolean(origin && new URL(origin).origin === request.nextUrl.origin);
  } catch {
    originMatches = false;
  }
  if (!originMatches) {
    return NextResponse.json({ error: { code: 'ORIGIN_INVALID' } }, { status: 403 });
  }

  const parsed = inquirySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Periksa kembali data inquiry.' } },
      { status: 400 },
    );
  }
  if (parsed.data.website) {
    return NextResponse.json({ data: { delivered: true }, error: null });
  }

  const salt = process.env.IP_HASH_SALT;
  if (!salt) {
    return NextResponse.json({ error: { code: 'INQUIRY_UNAVAILABLE' } }, { status: 503 });
  }
  const forwardedIp =
    request.headers.get('x-vercel-forwarded-for') ??
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ipKey = forwardedIp ? `inquiry-ip:${createHmac('sha256', salt).update(forwardedIp).digest('hex')}` : 'inquiry-ip:unknown';
  const limit = await consumeRateLimit(ipKey, 5, 900);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'Terlalu banyak inquiry. Coba lagi nanti.' } },
      { status: 429, headers: { 'Retry-After': '900' } },
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = process.env.INQUIRY_EMAIL ?? process.env.INITIAL_ADMIN_EMAIL;
  if (!apiKey || !from || !to) {
    return NextResponse.json({ error: { code: 'EMAIL_NOT_CONFIGURED' } }, { status: 503 });
  }

  const subject = `Inquiry landing page: ${parsed.data.category}`;
  const text = [
    'Inquiry baru dari landing page LokaSponsor',
    '',
    `Nama: ${parsed.data.name}`,
    `Email: ${parsed.data.email}`,
    `Kategori event: ${parsed.data.category}`,
    '',
    'Pesan:',
    parsed.data.message,
  ].join('\n');

  let response: Response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        reply_to: parsed.data.email,
        subject,
        text,
      }),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ error: { code: 'EMAIL_PROVIDER_UNAVAILABLE' } }, { status: 503 });
  }

  if (!response.ok) {
    return NextResponse.json({ error: { code: 'EMAIL_SEND_FAILED' } }, { status: 502 });
  }
  return NextResponse.json({ data: { delivered: true }, error: null }, { status: 201 });
}
