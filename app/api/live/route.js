export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { trackTrainLive } from '@/lib/railkit';
import { isTrainNumber, isValidTravelDate } from '@/lib/validation';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request) {
  try {
    const limit = checkRateLimit(`live:${getClientKey(request)}`, 60);
    if (!limit.allowed) {
      return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds), 'Cache-Control': 'no-store' },
      });
    }

    const { searchParams } = new URL(request.url);
    const trainNumber = String(searchParams.get('train') || '').trim();
    const date = searchParams.get('date') || 'today';

    if (!isTrainNumber(trainNumber)) {
      return NextResponse.json(
        { success: false, error: 'Train number must be 5 digits (e.g. 12952).' },
        { status: 400 }
      );
    }

    if (!isValidTravelDate(date)) {
      return NextResponse.json(
        { success: false, error: 'Date must be "today", "yesterday", or DD-MM-YYYY.' },
        { status: 400 }
      );
    }

    const result = await trackTrainLive(trainNumber, date);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Live tracking request failed:', error);
    return NextResponse.json(
      { success: false, error: 'Live tracking is temporarily unavailable. Please retry.' },
      { status: 500 }
    );
  }
}
