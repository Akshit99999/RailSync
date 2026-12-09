export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getPNRDetails } from '@/lib/railkit';
import { isPnr } from '@/lib/validation';
import { checkRateLimit, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(request) {
  try {
    const limit = checkRateLimit(`pnr:${getClientKey(request)}`, 30);
    if (!limit.allowed) {
      return NextResponse.json(rateLimitResponse(limit.retryAfterSeconds), {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds), 'Cache-Control': 'no-store' },
      });
    }

    const { searchParams } = new URL(request.url);
    const pnr = String(searchParams.get('pnr') || '').trim();

    if (!isPnr(pnr)) {
      return NextResponse.json(
        { success: false, error: 'PNR must be exactly 10 digits.' },
        { status: 400 }
      );
    }

    const result = await getPNRDetails(pnr);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('PNR query failed:', error);
    return NextResponse.json(
      { success: false, error: 'PNR lookup is temporarily unavailable. Please retry.' },
      { status: 500 }
    );
  }
}
