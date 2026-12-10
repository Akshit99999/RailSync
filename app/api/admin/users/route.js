export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { listUsers } from '@/lib/auth/user';

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
  }
  if (!hasPermission(user, PERMISSIONS.ADMIN_USERS_READ)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = String(searchParams.get('q') || '').slice(0, 100);
  const requestedPage = Number(searchParams.get('page'));
  const page = Number.isFinite(requestedPage) && requestedPage >= 1 ? Math.floor(requestedPage) : 1;
  const limit = 25;
  const result = await listUsers({ search, limit, offset: (page - 1) * limit });

  return NextResponse.json(
    { success: true, ...result, page, limit },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
