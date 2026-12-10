/**
 * Lightweight in-memory fixed-window rate limiter.
 *
 * This is a per-instance safeguard, not a global quota. For multi-instance
 * deployments, back it with a shared store (Redis/Upstash).
 */
const buckets = new Map();
const MAX_BUCKETS = 5000;

export function getClientKey(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : request.headers.get('x-real-ip') || 'local';
  return String(ip).slice(0, 64) || 'local';
}

export function checkRateLimit(bucketKey, limit = 60, windowMs = 60_000) {
  const now = Date.now();
  const current = buckets.get(bucketKey);

  if (!current || current.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      for (const [key, value] of buckets) {
        if (value.resetAt <= now) buckets.delete(key);
      }
    }
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  current.count += 1;

  if (current.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  return { allowed: true, remaining: limit - current.count, retryAfterSeconds: 0 };
}

export function rateLimitResponse(retryAfterSeconds) {
  return {
    success: false,
    error: 'Too many requests. Please slow down and try again shortly.',
    retryAfterSeconds,
  };
}
