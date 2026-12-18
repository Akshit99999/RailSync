import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';
import { POPULAR_STATIONS } from '../lib/stations-data.js';

const root = process.cwd();
const database = process.env.MYSQL_DATABASE || 'railsync';
const baseConfig = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'railsync_app',
  password: process.env.MYSQL_PASSWORD || '',
  multipleStatements: true,
  charset: 'utf8mb4',
  ...(process.env.MYSQL_HOST && !['127.0.0.1', 'localhost'].includes(process.env.MYSQL_HOST)
    ? { ssl: { rejectUnauthorized: false } }
    : {}),
};

let connection;

try {
  connection = await mysql.createConnection({ ...baseConfig, database });
} catch (error) {
  if (error.code !== 'ER_BAD_DB_ERROR') throw error;

  // A fresh install has no database yet; create it with a server-level
  // connection before applying the schema.
  try {
    const admin = await mysql.createConnection(baseConfig);
    await admin.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await admin.end();
  } catch (createError) {
    console.error(
      `Database "${database}" does not exist and could not be created (${createError.code || createError.message}).\n` +
        'Create it once as a privileged user, or grant the app user CREATE:\n' +
        `  CREATE DATABASE ${database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n`
    );
    process.exit(1);
  }

  connection = await mysql.createConnection({ ...baseConfig, database });
}

try {
  await connection.query(readFileSync(resolve(root, 'db/schema.sql'), 'utf8'));

  // RailCare facilities and boarding guides use foreign keys to the station
  // and train masters. Seed those before the SQL files that reference them.
  const stationRows = POPULAR_STATIONS.map((station) => [
    station.code,
    station.name,
    station.state || 'Unknown',
    station.zone || 'NR',
    station.lat,
    station.lng,
    0,
  ]);
  for (let index = 0; index < stationRows.length; index += 100) {
    await connection.query(
      `INSERT INTO stations
        (station_code, station_name, state, railway_zone, latitude, longitude, elevation_meters)
       VALUES ?
       ON DUPLICATE KEY UPDATE
         station_name = VALUES(station_name),
         state = VALUES(state),
         railway_zone = VALUES(railway_zone),
         latitude = VALUES(latitude),
         longitude = VALUES(longitude)`,
      [stationRows.slice(index, index + 100)]
    );
  }

  await connection.query(readFileSync(resolve(root, 'db/seed.sql'), 'utf8'));
  await connection.query(readFileSync(resolve(root, 'db/seed-railcare.sql'), 'utf8'));

  for (const migration of ['001_auth_rbac', '002_railcare']) {
    await connection.execute(
      'INSERT INTO schema_migrations (migration) VALUES (?) ON DUPLICATE KEY UPDATE migration = VALUES(migration)',
      [migration]
    );
  }

  const [roleRows] = await connection.query('SELECT slug, name FROM roles ORDER BY role_rank');
  const [permissionRows] = await connection.query('SELECT COUNT(*) AS total FROM permissions');
  const [facilityRows] = await connection.query('SELECT COUNT(*) AS total FROM railcare_facilities');
  console.log(`RailSync database ready at ${baseConfig.host}:${baseConfig.port}/${database}`);
  console.log(`Roles: ${roleRows.map((row) => row.slug).join(', ')}`);
  console.log(`Permissions: ${permissionRows[0].total}`);
  console.log(`RailCare facilities: ${facilityRows[0].total}`);
} finally {
  await connection.end();
}
