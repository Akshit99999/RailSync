export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { isSameOrigin, readJson } from '@/lib/auth/request';
import { getPreferences, savePreferences } from '@/lib/railcare/preferences';
import { validatePreferences } from '@/lib/railcare/validation';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

function unauthorized() {
  return NextResponse.json(
    { success: false, error: 'Sign in to manage accessibility preferences.' },
    { status: 401 }
  );
}

export async function GET(request) {
  const limit = checkRateLimit(`railcare-prefs:${getClientKey(request)}`, 60);
  if (!limit.allowed) {
    return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), { status: 429 });
  }

  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user, PERMISSIONS.RAILCARE_PREFS_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  return NextResponse.json(
    { success: true, preferences: await getPreferences(user.userId) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PUT(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user, PERMISSIONS.RAILCARE_PREFS_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const limit = checkRateLimit(`railcare-prefs-write:${user.userId}`, 30);
  if (!limit.allowed) {
    return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), { status: 429 });
  }

  const body = await readJson(request);
  const result = validatePreferences(body || {});
  if (result.error) {
    return NextResponse.json({ success: false, error: result.error }, { status: 400 });
  }

  const preferences = await savePreferences(user.userId, result.values);
  return NextResponse.json({ success: true, preferences });
}
