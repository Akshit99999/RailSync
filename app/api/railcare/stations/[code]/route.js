export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getStationSupport } from '@/lib/railcare/facilities';
import { isStationCode, normalizeStationCode } from '@/lib/validation';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request, { params }) {
  const limit = checkRateLimit(`railcare-station:${getClientKey(request)}`, 120);
  if (!limit.allowed) {
    return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
      status: 429,
      headers: {
        'Retry-After': String(limit.retryAfterSeconds),
        'Cache-Control': 'no-store',
      },
    });
  }

  const { code } = await params;
  const stationCode = normalizeStationCode(code);
  if (!isStationCode(stationCode)) {
    return NextResponse.json(
      { success: false, error: 'Invalid station code.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const result = await getStationSupport(stationCode, {
      trainNumber: searchParams.get('train') || null,
      coachCode: searchParams.get('coach') || null,
    });

    if (!result) {
      return NextResponse.json(
        { success: false, error: 'Station not found.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      { success: true, ...result },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('RailCare station request failed:', error);
    return NextResponse.json(
      { success: false, error: 'Station support information is temporarily unavailable.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
