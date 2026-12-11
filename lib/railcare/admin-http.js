import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission } from '@/lib/auth/authorize';
import { isSameOrigin } from '@/lib/auth/request';

/**
 * Shared guard for RailCare admin/operator mutations.
 * Returns { user } or { error: NextResponse } so routes can return early.
 */
export async function requireRailCareManager(request, permission, { mutate = false } = {}) {
  if (mutate && !isSameOrigin(request)) {
    return {
      error: NextResponse.json(
        { success: false, error: 'Invalid request origin.' },
        { status: 403 }
      ),
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      error: NextResponse.json({ success: false, error: 'Sign in required.' }, { status: 401 }),
    };
  }
  if (!hasPermission(user, permission)) {
    return {
      error: NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 }),
    };
  }

  return { user };
}

export function railCareError(error, fallback) {
  if (error?.status) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: error.status }
    );
  }
  console.error(fallback, error);
  return NextResponse.json(
    { success: false, error: 'The request could not be completed.' },
    { status: 500 }
  );
}
