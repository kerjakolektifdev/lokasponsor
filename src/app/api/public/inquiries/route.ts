import { createHmac } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { consumeRateLimit } from '@/lib/security/rate-limit';
import { buildInquiryEmail } from '@/lib/email/inquiry-template';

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

  const body = await request.json().catch(() => null) as {
    name?: unknown;
    email?: unknown;
    category?: unknown;
    message?: unknown;
    website?: unknown;
  } | null;
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const category = typeof body?.category === 'string' && body.category.trim()
    ? body.category.trim().slice(0, 100)
    : 'Other';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const website = typeof body?.website === 'string' ? body.website.trim() : '';

  if (
    name.length < 1 || name.length > 200 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    message.length < 1 || message.length > 5000
  ) {
    return NextResponse.json(
      {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Periksa kembali nama, email, dan pesan inquiry.',
          details: { nameLength: name.length, emailLength: email.length, messageLength: message.length },
        },
      },
      { status: 400 },
    );
  }
  if (website) {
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

  const subject = `Inquiry landing page: ${category}`;
  const text = [
    'Inquiry baru dari landing page LokaSponsor',
    '',
    `Nama: ${name}`,
    `Email: ${email}`,
    `Kategori event: ${category}`,
    '',
    'Pesan:',
    message,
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
        reply_to: email,
        subject,
        text,
        html: buildInquiryEmail({ name, email, category, message }),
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
