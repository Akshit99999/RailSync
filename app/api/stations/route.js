export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { findStation, POPULAR_STATIONS } from '@/lib/stations-data';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request) {
  try {
    const limit = checkRateLimit(`stations:${getClientKey(request)}`, 120);
    if (!limit.allowed) {
      return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      });
    }

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') || '').trim().slice(0, 40);

    if (!query) {
      return NextResponse.json({
        success: true,
        stations: POPULAR_STATIONS.slice(0, 15)
      });
    }

    const matches = findStation(query);
    return NextResponse.json({
      success: true,
      stations: matches.slice(0, 10)
    });
  } catch (error) {
    console.error('Station search failed:', error);
    return NextResponse.json(
      { success: false, error: 'Station search is temporarily unavailable.' },
      { status: 500 }
    );
  }
}
