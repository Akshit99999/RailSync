export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { findTrainsBetween } from '@/lib/railkit';
import { isStationCode, isValidTravelDate, normalizeStationCode } from '@/lib/validation';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request) {
  try {
    const limit = checkRateLimit(`search:${getClientKey(request)}`, 60);
    if (!limit.allowed) {
      return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      });
    }

    const { searchParams } = new URL(request.url);
    const from = normalizeStationCode(searchParams.get('from'));
    const to = normalizeStationCode(searchParams.get('to'));
    const date = searchParams.get('date') || '';

    if (!isStationCode(from) || !isStationCode(to)) {
      return NextResponse.json(
        { success: false, error: 'Provide both source and destination station codes (e.g. NDLS, MMCT).' },
        { status: 400 }
      );
    }

    if (from === to) {
      return NextResponse.json(
        { success: false, error: 'Source and destination stations must be different.' },
        { status: 400 }
      );
    }

    if (date && !isValidTravelDate(date)) {
      return NextResponse.json(
        { success: false, error: 'Date must be "today", "yesterday", or a valid DD-MM-YYYY date.' },
        { status: 400 }
      );
    }

    const result = await findTrainsBetween(from, to, date);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Train search failed:', error);
    return NextResponse.json(
      { success: false, error: 'Train search is temporarily unavailable. Please retry.' },
      { status: 500 }
    );
  }
}
