export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { listMyReports } from '@/lib/railcare/reports';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
  }
  if (!hasPermission(user, PERMISSIONS.RAILCARE_REPORT_SUBMIT)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  return NextResponse.json(
    { success: true, reports: await listMyReports(user.userId) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
