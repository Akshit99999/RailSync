import { randomBytes, randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { query } from '@/lib/mysql';
import { hashSessionToken } from '@/lib/auth/token';

export const SESSION_COOKIE = 'railsync_session';
const SESSION_DAYS = 7;

export { hashSessionToken };

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.AUTH_COOKIE_SECURE === 'true',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}

export async function createSession(userId, { ipHash = null, userAgent = null } = {}) {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const expiresSql = expiresAt.toISOString().slice(0, 19).replace('T', ' ');

  await query('DELETE FROM auth_sessions WHERE expires_at <= UTC_TIMESTAMP()');
  await query(
    `INSERT INTO auth_sessions
      (session_id, user_id, token_hash, expires_at, ip_hash, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [randomUUID(), userId, tokenHash, expiresSql, ipHash, String(userAgent || '').slice(0, 255)]
  );

  return token;
}

export async function setSessionCookie(token) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, cookieOptions());
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE, '', { ...cookieOptions(), maxAge: 0 });
}

async function readSessionUser() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await query(
    `SELECT u.user_id, u.email, u.full_name, u.created_at,
            r.slug AS role, r.name AS role_name,
            GROUP_CONCAT(p.slug ORDER BY p.slug SEPARATOR ',') AS permissions
       FROM auth_sessions s
       JOIN users u ON u.user_id = s.user_id
       JOIN roles r ON r.role_id = u.role_id
       LEFT JOIN role_permissions rp ON rp.role_id = r.role_id
       LEFT JOIN permissions p ON p.permission_id = rp.permission_id
      WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()
      GROUP BY u.user_id, u.email, u.full_name, u.created_at, r.slug, r.name
      LIMIT 1`,
    [hashSessionToken(token)]
  );

  if (!rows.length) return null;
  const row = rows[0];
  return {
    userId: row.user_id,
    email: row.email,
    fullName: row.full_name,
    createdAt: row.created_at,
    role: row.role,
    roleName: row.role_name,
    permissions: row.permissions ? row.permissions.split(',') : [],
  };
}

export async function getCurrentUser() {
  return readSessionUser();
}

export async function deleteCurrentSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await query('DELETE FROM auth_sessions WHERE token_hash = ?', [hashSessionToken(token)]);
  }
  await clearSessionCookie();
}

export async function deleteExpiredSessionsForUser(userId) {
  await query('DELETE FROM auth_sessions WHERE user_id = ? AND expires_at <= UTC_TIMESTAMP()', [userId]);
}
