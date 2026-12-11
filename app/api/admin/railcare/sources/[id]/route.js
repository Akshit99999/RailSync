export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { PERMISSIONS } from '@/lib/auth/authorize';
import { readJson } from '@/lib/auth/request';
import { archiveSource, updateSource } from '@/lib/railcare/admin';
import { railCareError, requireRailCareManager } from '@/lib/railcare/admin-http';

export async function PATCH(request, { params }) {
  const auth = await requireRailCareManager(request, PERMISSIONS.RAILCARE_SOURCES_MANAGE, {
    mutate: true,
  });
  if (auth.error) return auth.error;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
  }

  try {
    const source = await updateSource({
      sourceId: id,
      actorUserId: auth.user.userId,
      input: body,
    });
    return NextResponse.json({ success: true, source });
  } catch (error) {
    return railCareError(error, 'RailCare source update failed:');
  }
}

export async function DELETE(request, { params }) {
  const auth = await requireRailCareManager(request, PERMISSIONS.RAILCARE_SOURCES_MANAGE, {
    mutate: true,
  });
  if (auth.error) return auth.error;

  const { id } = await params;
  try {
    const result = await archiveSource({ sourceId: id, actorUserId: auth.user.userId });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return railCareError(error, 'RailCare source archive failed:');
  }
}
