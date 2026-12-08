const REDIRECT_ORIGIN = 'https://lokasponsor.invalid';

export function getSafeRedirectPath(value: string | null, fallback = '/dashboard') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return fallback;
  }

  try {
    const url = new URL(value, REDIRECT_ORIGIN);
    if (url.origin !== REDIRECT_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function getConfiguredAppUrl(fallback: string) {
  const configured = process.env.NEXT_PUBLIC_APP_URL ?? fallback;
  try {
    const url = new URL(configured);
    return ['http:', 'https:'].includes(url.protocol) ? url.origin : new URL(fallback).origin;
  } catch {
    return new URL(fallback).origin;
  }
}
