export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { countAdmins, getUserById, updateUserRole } from '@/lib/auth/user';
import { writeAuditEvent } from '@/lib/auth/audit';
import { getRequestIp, hashIp, isSameOrigin, readJson } from '@/lib/auth/request';

const ALLOWED_ROLES = ['passenger', 'operator', 'admin'];

export async function PATCH(request, { params }) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }

  const actor = await getCurrentUser();
  if (!actor) {
    return NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 });
  }
  if (!hasPermission(actor, PERMISSIONS.ADMIN_USERS_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const { id } = await params;
  const body = await readJson(request);
  const role = String(body?.role || '').trim();
  if (!ALLOWED_ROLES.includes(role)) {
    return NextResponse.json({ success: false, error: 'Invalid role.' }, { status: 400 });
  }

  const target = await getUserById(id);
  if (!target) {
    return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
  }

  const removingAdmin = target.role === 'admin' && role !== 'admin';
  if (removingAdmin && (await countAdmins()) <= 1) {
    return NextResponse.json(
      { success: false, error: 'At least one administrator must remain.' },
      { status: 400 }
    );
  }

  const result = await updateUserRole(id, role);
  if (!result) {
    return NextResponse.json({ success: false, error: 'Unable to update role.' }, { status: 400 });
  }

  await writeAuditEvent({
    actorUserId: actor.userId,
    action: 'admin.role.update',
    targetType: 'user',
    targetId: id,
    metadata: { from: result.previousRole, to: role },
    ipHash: hashIp(getRequestIp(request)),
  });

  return NextResponse.json({ success: true, user: await getUserById(id) });
}
