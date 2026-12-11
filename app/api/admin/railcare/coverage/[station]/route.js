export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { PERMISSIONS } from '@/lib/auth/authorize';
import { readJson } from '@/lib/auth/request';
import { updateCoverage } from '@/lib/railcare/admin';
import { railCareError, requireRailCareManager } from '@/lib/railcare/admin-http';

export async function PATCH(request, { params }) {
  const auth = await requireRailCareManager(request, PERMISSIONS.RAILCARE_COVERAGE_MANAGE, {
    mutate: true,
  });
  if (auth.error) return auth.error;

  const { station } = await params;
  const body = await readJson(request);
  if (!body) {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
  }

  try {
    const coverage = await updateCoverage({
      stationCode: station,
      actorUserId: auth.user.userId,
      status: body.status,
      note: body.note,
    });
    return NextResponse.json({ success: true, coverage });
  } catch (error) {
    return railCareError(error, 'RailCare coverage update failed:');
  }
}
