export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { listReviewQueue } from '@/lib/railcare/reports';

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
  }
  if (!hasPermission(user, PERMISSIONS.RAILCARE_REPORTS_REVIEW)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const result = await listReviewQueue({
    status: searchParams.get('status') || 'unverified',
    station: searchParams.get('station') || '',
    type: searchParams.get('type') || '',
    page: searchParams.get('page') || 1,
  });

  return NextResponse.json(
    { success: true, ...result },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
