import mysql from 'mysql2/promise';

const connection = await mysql.createConnection({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'railsync_app',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'railsync',
});

try {
  const [rows] = await connection.query(
    'SELECT DATABASE() AS db, VERSION() AS version, CURRENT_USER() AS user'
  );
  const [tables] = await connection.query(
    "SELECT COUNT(*) AS total FROM information_schema.tables WHERE table_schema = DATABASE()"
  );
  console.log(rows[0]);
  console.log({ tables: tables[0].total });
} finally {
  await connection.end();
}
