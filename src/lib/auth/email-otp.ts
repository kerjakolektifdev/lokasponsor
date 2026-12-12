import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export type OtpSession = {
  userId: string;
  sessionHash: string;
  expiresAt: number;
};

export function getOtpSecret() {
  return process.env.OTP_HASH_SALT ?? process.env.IP_HASH_SALT ?? '';
}

export function hashOtpCode(code: string, sessionHash: string) {
  const secret = getOtpSecret();
  return createHmac('sha256', secret).update(`otp:${sessionHash}:${code}`).digest('hex');
}

export function createOtpCode() {
  return String(randomBytes(3).readUIntBE(0, 3) % 1000000).padStart(6, '0');
}

export function getSessionHash(accessToken: string) {
  const payload = accessToken.split('.')[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as { session_id?: string };
    return claims.session_id ? createHash('sha256').update(claims.session_id).digest('hex') : null;
  } catch {
    return null;
  }
}

export function createOtpCookieValue(session: OtpSession) {
  const secret = getOtpSecret();
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifyOtpCookieValue(value: string | undefined, expectedSessionHash: string, userId: string) {
  if (!value) return false;
  const secret = getOtpSecret();
  if (!secret) return false;
  const [payload, signature] = value.split('.');
  if (!payload || !signature) return false;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (signatureBuffer.length !== expectedBuffer.length) return false;
  if (!timingSafeEqual(signatureBuffer, expectedBuffer)) return false;
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as OtpSession;
    return session.userId === userId && session.sessionHash === expectedSessionHash && session.expiresAt > Date.now();
  } catch {
    return false;
  }
}
