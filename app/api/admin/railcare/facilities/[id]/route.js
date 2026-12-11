export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { PERMISSIONS } from '@/lib/auth/authorize';
import { readJson } from '@/lib/auth/request';
import { archiveFacility, getAdminFacility, updateFacility } from '@/lib/railcare/admin';
import { railCareError, requireRailCareManager } from '@/lib/railcare/admin-http';

export async function GET(request, { params }) {
  const auth = await requireRailCareManager(request, PERMISSIONS.RAILCARE_FACILITIES_MANAGE);
  if (auth.error) return auth.error;

  const { id } = await params;
  const facility = await getAdminFacility(id);
  if (!facility) {
    return NextResponse.json({ success: false, error: 'Facility not found.' }, { status: 404 });
  }
  return NextResponse.json(
    { success: true, facility },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PATCH(request, { params }) {
  const auth = await requireRailCareManager(request, PERMISSIONS.RAILCARE_FACILITIES_MANAGE, {
    mutate: true,
  });
  if (auth.error) return auth.error;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
  }

  try {
    const facility = await updateFacility({
      facilityId: id,
      actorUserId: auth.user.userId,
      input: body,
    });
    return NextResponse.json({ success: true, facility });
  } catch (error) {
    return railCareError(error, 'RailCare facility update failed:');
  }
}

export async function DELETE(request, { params }) {
  const auth = await requireRailCareManager(request, PERMISSIONS.RAILCARE_FACILITIES_MANAGE, {
    mutate: true,
  });
  if (auth.error) return auth.error;

  const { id } = await params;
  try {
    const facility = await archiveFacility({ facilityId: id, actorUserId: auth.user.userId });
    return NextResponse.json({ success: true, facility });
  } catch (error) {
    return railCareError(error, 'RailCare facility archive failed:');
  }
}
