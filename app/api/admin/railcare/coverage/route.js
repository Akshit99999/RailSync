export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { PERMISSIONS } from '@/lib/auth/authorize';
import { listCoverage } from '@/lib/railcare/admin';
import { requireRailCareManager } from '@/lib/railcare/admin-http';

export async function GET(request) {
  const auth = await requireRailCareManager(request, PERMISSIONS.RAILCARE_COVERAGE_MANAGE);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const result = await listCoverage({
    q: searchParams.get('q') || '',
    page: searchParams.get('page') || 1,
  });

  return NextResponse.json(
    { success: true, ...result },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
