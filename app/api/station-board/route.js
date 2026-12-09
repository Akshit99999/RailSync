export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getStationLiveBoard } from '@/lib/railkit';
import { isStationCode, isValidBoardHours, normalizeStationCode } from '@/lib/validation';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request) {
  try {
    const limit = checkRateLimit(`board:${getClientKey(request)}`, 60);
    if (!limit.allowed) {
      return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      });
    }

    const { searchParams } = new URL(request.url);
    const station = normalizeStationCode(searchParams.get('station'));
    const hours = Number.parseInt(searchParams.get('hours') || '2', 10);
    // Provider keys belong in the server environment or an explicit header, never a URL.
    const customApiKey = request.headers.get('x-railkit-api-key') || '';

    if (!isStationCode(station)) {
      return NextResponse.json(
        { success: false, error: 'Station code is required (e.g. NDLS, CSMT, HWH).' },
        { status: 400 }
      );
    }

    if (!isValidBoardHours(hours)) {
      return NextResponse.json(
        { success: false, error: 'Hours must be 2, 4, or 8.' },
        { status: 400 }
      );
    }

    const result = await getStationLiveBoard(station, hours, customApiKey);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Station board query failed:', error);
    return NextResponse.json(
      { success: false, error: 'Station board is temporarily unavailable. Please retry.' },
      { status: 500 }
    );
  }
}
