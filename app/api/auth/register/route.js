export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { hashPassword } from '@/lib/auth/password';
import { createSession, setSessionCookie } from '@/lib/auth/session';
import { createUser, findUserByEmail } from '@/lib/auth/user';
import { writeAuditEvent } from '@/lib/auth/audit';
import { checkAuthThrottle, clearAuthThrottle } from '@/lib/auth/throttle';
import { getRequestIp, hashIp, isSameOrigin, readJson } from '@/lib/auth/request';
import {
  normalizeEmail,
  validateEmail,
  validateFullName,
  validatePassword,
} from '@/lib/auth-validation';

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }

  const ip = getRequestIp(request);
  const throttleKey = `register:${ip}`;
  const throttle = await checkAuthThrottle(throttleKey, 5, 10 * 60 * 1000);
  if (!throttle.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many registration attempts. Try again shortly.', retryAfterSeconds: throttle.retryAfterSeconds },
      { status: 429, headers: { 'Retry-After': String(throttle.retryAfterSeconds) } }
    );
  }

  const body = await readJson(request);
  if (!body) {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
  }

  const email = normalizeEmail(body.email);
  const fullName = String(body.fullName || '').trim();
  const password = String(body.password || '');
  const error =
    validateFullName(fullName) || validateEmail(email) || validatePassword(password);

  if (error) {
    return NextResponse.json({ success: false, error }, { status: 400 });
  }

  if (body.confirmPassword !== undefined && password !== body.confirmPassword) {
    return NextResponse.json({ success: false, error: 'Passwords do not match.' }, { status: 400 });
  }

  try {
    if (await findUserByEmail(email)) {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await createUser({ email, fullName, passwordHash });
    const token = await createSession(user.userId, {
      ipHash: hashIp(ip),
      userAgent: request.headers.get('user-agent'),
    });
    await setSessionCookie(token);
    await writeAuditEvent({
      actorUserId: user.userId,
      action: 'auth.register',
      targetType: 'user',
      targetId: user.userId,
      ipHash: hashIp(ip),
    });
    await clearAuthThrottle(throttleKey);

    return NextResponse.json({ success: true, user }, { status: 201 });
  } catch (errorResponse) {
    if (errorResponse?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }
    console.error('Registration failed:', errorResponse);
    return NextResponse.json(
      { success: false, error: 'Unable to create the account right now.' },
      { status: 500 }
    );
  }
}
