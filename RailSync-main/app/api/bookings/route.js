import { NextResponse } from 'next/server';
import { getPool, query } from '@/lib/db';

export async function GET() {
  try {
    const bookings = await query(
      `SELECT pnr_number, train_number, from_station_code, to_station_code,
              journey_date, travel_class, quota, total_fare, booking_status, created_at
       FROM bookings
       ORDER BY created_at DESC
       LIMIT 25`
    );
    return NextResponse.json({ source: 'mysql', bookings });
  } catch (error) {
    return NextResponse.json(
      { source: 'fallback', bookings: [], error: error.code || error.message },
      { status: 200 }
    );
  }
}

export async function POST(request) {
  const body = await request.json();
  const {
    pnrNumber,
    trainNumber,
    fromStationCode,
    toStationCode,
    journeyDate,
    travelClass = '3A',
    quota = 'GN',
    baseFare = 0,
    totalFare = 0,
    passengers = [],
  } = body;

  if (!pnrNumber || !trainNumber || !fromStationCode || !toStationCode || !journeyDate) {
    return NextResponse.json(
      { error: 'Missing required booking fields (pnrNumber, trainNumber, fromStationCode, toStationCode, journeyDate).' },
      { status: 400 }
    );
  }

  let connection;
  try {
    const pool = getPool();
    connection = await pool.getConnection();
    await connection.beginTransaction();

    await connection.execute(
      `INSERT INTO bookings (
        pnr_number, train_number, from_station_code, to_station_code,
        journey_date, travel_class, quota, total_base_fare, total_fare, booking_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMED')`,
      [
        pnrNumber,
        trainNumber,
        fromStationCode,
        toStationCode,
        journeyDate,
        travelClass,
        quota,
        Number(baseFare),
        Number(totalFare),
      ]
    );

    for (const pax of passengers) {
      await connection.execute(
        `INSERT INTO passengers (pnr_number, full_name, age, gender, berth_preference, current_status)
         VALUES (?, ?, ?, ?, ?, 'CNF')`,
        [
          pnrNumber,
          pax.name || 'Passenger',
          Number(pax.age || 25),
          pax.gender || 'M',
          pax.berth || 'LB',
        ]
      );
    }

    await connection.commit();
    return NextResponse.json({ source: 'mysql', saved: true, pnrNumber }, { status: 201 });
  } catch (error) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }
    return NextResponse.json(
      { source: 'fallback', saved: false, pnrNumber, error: error.code || error.message },
      { status: 200 }
    );
  } finally {
    if (connection) connection.release();
  }
}
