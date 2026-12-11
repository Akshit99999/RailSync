export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { isSameOrigin, readJson } from '@/lib/auth/request';
import { createFacility, listAdminFacilities } from '@/lib/railcare/admin';

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
  }
  if (!hasPermission(user, PERMISSIONS.RAILCARE_FACILITIES_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const result = await listAdminFacilities({
    q: searchParams.get('q') || '',
    station: searchParams.get('station') || '',
    type: searchParams.get('type') || '',
    status: searchParams.get('status') || '',
    active: searchParams.get('active') || 'active',
    page: searchParams.get('page') || 1,
  });

  return NextResponse.json(
    { success: true, ...result },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
  }
  if (!hasPermission(user, PERMISSIONS.RAILCARE_FACILITIES_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const body = await readJson(request);
  if (!body) {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
  }

  try {
    const facility = await createFacility({ actorUserId: user.userId, input: body });
    return NextResponse.json({ success: true, facility }, { status: 201 });
  } catch (error) {
    if (error.status) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }
    console.error('RailCare facility create failed:', error);
    return NextResponse.json(
      { success: false, error: 'The facility could not be created.' },
      { status: 500 }
    );
  }
}
