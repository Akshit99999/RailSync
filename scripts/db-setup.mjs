import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';

const root = process.cwd();
const database = process.env.MYSQL_DATABASE || 'railsync';
const baseConfig = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'railsync_app',
  password: process.env.MYSQL_PASSWORD || '',
  multipleStatements: true,
  charset: 'utf8mb4',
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
  await connection.query(readFileSync(resolve(root, 'db/seed.sql'), 'utf8'));
  await connection.execute(
    'INSERT INTO schema_migrations (migration) VALUES (?) ON DUPLICATE KEY UPDATE migration = VALUES(migration)',
    ['001_auth_rbac']
  );

  const [roleRows] = await connection.query('SELECT slug, name FROM roles ORDER BY role_rank');
  const [permissionRows] = await connection.query('SELECT COUNT(*) AS total FROM permissions');
  console.log(`RailSync database ready at ${baseConfig.host}:${baseConfig.port}/${database}`);
  console.log(`Roles: ${roleRows.map((row) => row.slug).join(', ')}`);
  console.log(`Permissions: ${permissionRows[0].total}`);
} finally {
  await connection.end();
}
