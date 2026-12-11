export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getJourney } from '@/lib/railcare/journey';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request) {
  const limit = checkRateLimit(`railcare-journey:${getClientKey(request)}`, 120);
  if (!limit.allowed) {
    return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
      status: 429,
      headers: {
        'Retry-After': String(limit.retryAfterSeconds),
        'Cache-Control': 'no-store',
      },
    });
  }

  try {
    const { searchParams } = new URL(request.url);
    const journey = await getJourney({
      trainNumber: searchParams.get('train') || '12952',
      date: searchParams.get('date') || 'today',
      coach: searchParams.get('coach') || '',
      stop: searchParams.get('stop') || '',
    });

    if (journey.error) {
      return NextResponse.json(
        { success: false, error: journey.error },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      { success: true, journey },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('RailCare journey request failed:', error);
    return NextResponse.json(
      { success: false, error: 'Journey support is temporarily unavailable.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
