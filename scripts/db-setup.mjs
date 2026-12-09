import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';

const root = process.cwd();
const config = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'railsync_app',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'railsync',
  multipleStatements: true,
  charset: 'utf8mb4',
};

const connection = await mysql.createConnection(config);

try {
  await connection.query(readFileSync(resolve(root, 'db/schema.sql'), 'utf8'));
  await connection.query(readFileSync(resolve(root, 'db/seed.sql'), 'utf8'));
  await connection.execute(
    'INSERT INTO schema_migrations (migration) VALUES (?) ON DUPLICATE KEY UPDATE migration = VALUES(migration)',
    ['001_auth_rbac']
  );

  const [roleRows] = await connection.query('SELECT slug, name FROM roles ORDER BY role_rank');
  const [permissionRows] = await connection.query('SELECT COUNT(*) AS total FROM permissions');
  console.log(`RailSync database ready at ${config.host}:${config.port}/${config.database}`);
  console.log(`Roles: ${roleRows.map((row) => row.slug).join(', ')}`);
  console.log(`Permissions: ${permissionRows[0].total}`);
} finally {
  await connection.end();
}
