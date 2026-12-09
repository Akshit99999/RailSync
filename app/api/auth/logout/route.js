export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { deleteCurrentSession, getCurrentUser } from '@/lib/auth/session';
import { writeAuditEvent } from '@/lib/auth/audit';
import { getRequestIp, hashIp, isSameOrigin } from '@/lib/auth/request';

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }

  try {
    const user = await getCurrentUser();
    await deleteCurrentSession();
    if (user) {
      await writeAuditEvent({
        actorUserId: user.userId,
        action: 'auth.logout',
        ipHash: hashIp(getRequestIp(request)),
      });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout failed:', error);
    return NextResponse.json({ success: false, error: 'Unable to sign out.' }, { status: 500 });
  }
}
