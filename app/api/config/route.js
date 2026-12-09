export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getActiveApiKey } from '@/lib/railkit';

/**
 * Read-only provider status.
 *
 * Provider credentials are configured with the server-only RAILKIT_API_KEY
 * environment variable. There is deliberately no unauthenticated endpoint that
 * lets a visitor replace the server's provider key.
 */
export async function GET() {
  const key = getActiveApiKey();
  const isConfigured = Boolean(key && key.length > 5);
  const maskedKey = isConfigured
    ? `${key.slice(0, 6)}••••••••${key.slice(-4)}`
    : null;

  return NextResponse.json(
    {
      configured: isConfigured,
      maskedKey,
      mode: isConfigured ? 'RAILKIT_LIVE_MODE' : 'TELEMETRY_SIMULATOR_MODE',
      configuration: 'Set RAILKIT_API_KEY in the server environment, then redeploy or restart.',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
