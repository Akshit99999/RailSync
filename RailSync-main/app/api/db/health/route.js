import { NextResponse } from 'next/server';
import { checkDbHealth } from '@/lib/db';

export async function GET() {
  const health = await checkDbHealth();
  return NextResponse.json(health, { status: health.connected ? 200 : 200 });
}
