import { query } from '@/lib/mysql';

function toSqlDate(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

export async function clearAuthThrottle(bucketKey) {
  await query('DELETE FROM auth_throttle WHERE bucket_key = ?', [bucketKey]);
}

export async function checkAuthThrottle(bucketKey, limit = 8, windowMs = 5 * 60 * 1000) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowMs);
  const nowSql = toSqlDate(now);
  const expiresSql = toSqlDate(expiresAt);

  await query(
    `INSERT INTO auth_throttle (bucket_key, attempt_count, window_started_at, expires_at)
     VALUES (?, 1, ?, ?)
     ON DUPLICATE KEY UPDATE
       attempt_count = IF(expires_at <= ?, 1, attempt_count + 1),
       window_started_at = IF(expires_at <= ?, ?, window_started_at),
       expires_at = IF(expires_at <= ?, ?, expires_at)`,
    [bucketKey, nowSql, expiresSql, nowSql, nowSql, nowSql, nowSql, expiresSql]
  );

  const rows = await query(
    'SELECT attempt_count, expires_at FROM auth_throttle WHERE bucket_key = ? LIMIT 1',
    [bucketKey]
  );
  const attemptCount = rows[0]?.attempt_count || 1;
  const resetAt = rows[0]?.expires_at ? new Date(`${rows[0].expires_at}Z`) : expiresAt;

  return {
    allowed: attemptCount <= limit,
    remaining: Math.max(0, limit - attemptCount),
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000)),
  };
}
