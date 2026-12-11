export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { PERMISSIONS } from '@/lib/auth/authorize';
import { readJson } from '@/lib/auth/request';
import { createSource, listSources } from '@/lib/railcare/admin';
import { railCareError, requireRailCareManager } from '@/lib/railcare/admin-http';

export async function GET(request) {
  const auth = await requireRailCareManager(request, PERMISSIONS.RAILCARE_SOURCES_MANAGE);
  if (auth.error) return auth.error;

  const sources = await listSources();
  return NextResponse.json(
    { success: true, sources },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request) {
  const auth = await requireRailCareManager(request, PERMISSIONS.RAILCARE_SOURCES_MANAGE, {
    mutate: true,
  });
  if (auth.error) return auth.error;

  const body = await readJson(request);
  if (!body) {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
  }

  try {
    const source = await createSource({ actorUserId: auth.user.userId, input: body });
    return NextResponse.json({ success: true, source }, { status: 201 });
  } catch (error) {
    return railCareError(error, 'RailCare source create failed:');
  }
}
