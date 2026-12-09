export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { listAuditEvents } from '@/lib/auth/user';

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
  }
  if (!hasPermission(user, PERMISSIONS.ADMIN_AUDIT_READ)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const limit = 50;
  const events = await listAuditEvents({ limit, offset: (page - 1) * limit });
  return NextResponse.json(
    { success: true, events, page, limit },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
