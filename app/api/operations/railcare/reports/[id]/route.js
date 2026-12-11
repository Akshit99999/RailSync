export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { isSameOrigin, readJson } from '@/lib/auth/request';
import { getReport, reviewReport } from '@/lib/railcare/reports';

async function operator(request) {
  if (!isSameOrigin(request)) {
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
      error: NextResponse.json(
        { success: false, error: 'Sign in required.' },
        { status: 401 }
      ),
    };
  }
  if (!hasPermission(user, PERMISSIONS.RAILCARE_REPORTS_REVIEW)) {
    return {
      error: NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 }),
    };
  }
  return { user };
}

export async function GET(request, { params }) {
  const auth = await operator(request);
  if (auth.error) return auth.error;

  const { id } = await params;
  const report = await getReport(id);
  if (!report) {
    return NextResponse.json({ success: false, error: 'Report not found.' }, { status: 404 });
  }
  return NextResponse.json(
    { success: true, report },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PATCH(request, { params }) {
  const auth = await operator(request);
  if (auth.error) return auth.error;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) {
    return NextResponse.json({ success: false, error: 'Invalid request body.' }, { status: 400 });
  }

  try {
    const result = await reviewReport({
      reportId: id,
      actorUserId: auth.user.userId,
      action: String(body.action || ''),
      note: body.note,
      facilityUpdate: body.facilityUpdate || null,
    });

    if (result.conflict) {
      return NextResponse.json(
        { success: false, error: 'This report was already reviewed. Refresh the queue.' },
        { status: 409 }
      );
    }

    return NextResponse.json({ success: true, report: result.report });
  } catch (error) {
    if (error.status) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }
    console.error('RailCare report review failed:', error);
    return NextResponse.json(
      { success: false, error: 'The review could not be saved. Please try again.' },
      { status: 500 }
    );
  }
}
