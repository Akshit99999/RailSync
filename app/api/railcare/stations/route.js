export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { listStationsWithSupport } from '@/lib/railcare/facilities';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request) {
  const limit = checkRateLimit(`railcare-stations:${getClientKey(request)}`, 120);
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
    const result = await listStationsWithSupport({
      q: searchParams.get('q') || '',
      page: searchParams.get('page') || 1,
    });
    return NextResponse.json(
      { success: true, ...result },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('RailCare station directory request failed:', error);
    return NextResponse.json(
      { success: false, error: 'The station directory is temporarily unavailable.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
