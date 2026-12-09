export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { hasPermission, PERMISSIONS } from '@/lib/auth/authorize';
import {
  deleteSavedTrain,
  listSavedTrains,
  saveTrain,
} from '@/lib/auth/saved';
import { isTrainNumber } from '@/lib/validation';
import { isSameOrigin, readJson } from '@/lib/auth/request';

function unauthorized() {
  return NextResponse.json({ success: false, error: 'Sign in to manage saved trains.' }, { status: 401 });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user, PERMISSIONS.SAVED_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }
  const trains = await listSavedTrains(user.userId);
  return NextResponse.json({ success: true, trains }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user, PERMISSIONS.SAVED_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const body = await readJson(request);
  const trainNumber = String(body?.trainNumber || '').trim();
  const trainName = String(body?.trainName || '').trim();
  if (!isTrainNumber(trainNumber) || !trainName) {
    return NextResponse.json(
      { success: false, error: 'A valid train number and name are required.' },
      { status: 400 }
    );
  }

  await saveTrain(user.userId, {
    trainNumber,
    trainName: trainName.slice(0, 120),
    origin: String(body?.origin || '').slice(0, 10),
    destination: String(body?.destination || '').slice(0, 10),
  });
  const trains = await listSavedTrains(user.userId);
  return NextResponse.json({ success: true, trains });
}

export async function DELETE(request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ success: false, error: 'Invalid request origin.' }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (!hasPermission(user, PERMISSIONS.SAVED_MANAGE)) {
    return NextResponse.json({ success: false, error: 'Not permitted.' }, { status: 403 });
  }

  const trainNumber = new URL(request.url).searchParams.get('train');
  if (!isTrainNumber(trainNumber)) {
    return NextResponse.json({ success: false, error: 'Invalid train number.' }, { status: 400 });
  }

  await deleteSavedTrain(user.userId, trainNumber);
  return NextResponse.json({ success: true });
}
