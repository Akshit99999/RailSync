export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { deleteSavedPnr, listSavedPnrs, savePnr } from '@/lib/auth/saved';
import { isPnr } from '@/lib/validation';
import { isSameOrigin, readJson } from '@/lib/auth/request';

function unauthorized() {
  return NextResponse.json({ success: false, error: 'Sign in to manage saved PNRs.' }, { status: 401 });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user, PERMISSIONS.SAVED_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }
  const pnrs = await listSavedPnrs(user.userId);
  return NextResponse.json({ success: true, pnrs }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user, PERMISSIONS.SAVED_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const body = await readJson(request);
  const pnrNumber = String(body?.pnrNumber || '').trim();
  if (!isPnr(pnrNumber)) {
    return NextResponse.json({ success: false, error: 'PNR must be exactly 10 digits.' }, { status: 400 });
  }

  await savePnr(user.userId, { pnrNumber, payload: body?.payload || {} });
  const pnrs = await listSavedPnrs(user.userId);
  return NextResponse.json({ success: true, pnrs });
}

export async function DELETE(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user, PERMISSIONS.SAVED_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const pnrNumber = new URL(request.url).searchParams.get('pnr');
  if (!isPnr(pnrNumber)) {
    return NextResponse.json({ success: false, error: 'Invalid PNR.' }, { status: 400 });
  }

  await deleteSavedPnr(user.userId, pnrNumber);
  return NextResponse.json({ success: true });
}
