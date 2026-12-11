export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import { isSameOrigin, readJson } from '@/lib/auth/request';
import { createReport } from '@/lib/railcare/reports';
import { validateReportInput } from '@/lib/railcare/validation';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { success: false, error: 'Sign in to submit a facility report.' },
      { status: 401 }
    );
  }
  if (!hasPermission(user, PERMISSIONS.RAILCARE_REPORT_SUBMIT)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const limit = checkRateLimit(`railcare-report:${user.userId}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
      status: 429,
      headers: { 'Retry-After': String(limit.retryAfterSeconds) },
    });
  }

  const body = await readJson(request);
  const validation = validateReportInput(body || {});
  if (validation.error) {
    return NextResponse.json({ success: false, error: validation.error }, { status: 400 });
  }

  try {
    const result = await createReport({ userId: user.userId, values: validation.values });
    if (result.error) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        report: {
          reference: result.report.reference,
          status: result.report.status,
          stationCode: result.report.stationCode,
          stationName: result.report.stationName,
          createdAt: result.report.createdAt,
        },
      },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('RailCare report submission failed:', error);
    return NextResponse.json(
      { success: false, error: 'The report could not be recorded. Please try again.' },
      { status: 500 }
    );
  }
}
