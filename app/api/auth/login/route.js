export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { verifyPassword } from '@/lib/auth/password';
import {
  createSession,
  deleteExpiredSessionsForUser,
  setSessionCookie,
} from '@/lib/auth/session';
import { findUserByEmail } from '@/lib/auth/user';
import { writeAuditEvent } from '@/lib/auth/audit';
import { checkAuthThrottle, clearAuthThrottle } from '@/lib/auth/throttle';
import { getRequestIp, hashIp, isSameOrigin, readJson } from '@/lib/auth/request';
import { normalizeEmail, validateEmail } from '@/lib/auth-validation';

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }

  const ip = getRequestIp(request);
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const password = String(body?.password || '');
  const emailKey = createHash('sha256').update(email).digest('hex').slice(0, 24);
  const throttleKey = `login:${ip}:${emailKey}`;
  const throttle = await checkAuthThrottle(throttleKey, 8, 5 * 60 * 1000);

  if (!throttle.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many sign-in attempts. Try again shortly.', retryAfterSeconds: throttle.retryAfterSeconds },
      { status: 429, headers: { 'Retry-After': String(throttle.retryAfterSeconds) } }
    );
  }

  if (!body || validateEmail(email) || !password) {
    return NextResponse.json(
      { success: false, error: 'Email or password is incorrect.' },
      { status: 401 }
    );
  }

  try {
    const account = await findUserByEmail(email);
    const valid = account ? await verifyPassword(password, account.password_hash) : false;

    if (!account || !valid) {
      await writeAuditEvent({
        action: 'auth.login.failed',
        targetType: 'email',
        targetId: email,
        ipHash: hashIp(ip),
      });
      return NextResponse.json(
        { success: false, error: 'Email or password is incorrect.' },
        { status: 401 }
      );
    }

    await deleteExpiredSessionsForUser(account.user_id);
    const token = await createSession(account.user_id, {
      ipHash: hashIp(ip),
      userAgent: request.headers.get('user-agent'),
    });
    await setSessionCookie(token);
    await writeAuditEvent({
      actorUserId: account.user_id,
      action: 'auth.login',
      ipHash: hashIp(ip),
    });
    // Successful sign-ins should not count toward the brute-force window.
    await clearAuthThrottle(throttleKey);

    return NextResponse.json({
      success: true,
      user: {
        userId: account.user_id,
        email: account.email,
        fullName: account.full_name,
        role: account.role,
        roleName: account.role_name,
      },
    });
  } catch (error) {
    console.error('Login failed:', error);
    return NextResponse.json(
      { success: false, error: 'Sign-in is temporarily unavailable.' },
      { status: 500 }
    );
  }
}
