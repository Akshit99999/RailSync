export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { listFacilities } from '@/lib/railcare/facilities';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request) {
  const limit = checkRateLimit(`railcare-facilities:${getClientKey(request)}`, 120);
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
    const result = await listFacilities({
      q: searchParams.get('q') || '',
      station: searchParams.get('station') || '',
      type: searchParams.get('type') || '',
      platform: searchParams.get('platform') || '',
      need: searchParams.get('need') || '',
      status: searchParams.get('status') || '',
      page: searchParams.get('page') || 1,
    });

    return NextResponse.json(
      { success: true, ...result },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('RailCare facility directory request failed:', error);
    return NextResponse.json(
      { success: false, error: 'The facility directory is temporarily unavailable.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
