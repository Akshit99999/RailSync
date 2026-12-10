import { createHash } from 'node:crypto';

export function getRequestIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  const raw = forwarded ? forwarded.split(',')[0].trim() : request.headers.get('x-real-ip') || 'local';
  // Client-controlled header; keep it short enough for throttle bucket keys.
  return String(raw).slice(0, 64) || 'local';
}

export function hashIp(ip) {
  return createHash('sha256').update(String(ip || 'local')).digest('hex');
}

export function isSameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const requestHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
    return Boolean(requestHost) && originHost === requestHost;
  } catch {
    return false;
  }
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
