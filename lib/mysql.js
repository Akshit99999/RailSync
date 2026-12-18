import mysql from 'mysql2/promise';

const poolConfig = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'railsync_app',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'railsync',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: 'Z',
  dateStrings: true,
  ...(process.env.MYSQL_HOST && !['127.0.0.1', 'localhost'].includes(process.env.MYSQL_HOST)
    ? { ssl: { rejectUnauthorized: false } }
    : {}),
};

// Next development reloads modules; reuse one pool so MySQL connections do not leak.
const globalForDb = globalThis;
export const pool = globalForDb.__railsyncMysqlPool || mysql.createPool(poolConfig);
if (process.env.NODE_ENV !== 'production') globalForDb.__railsyncMysqlPool = pool;

export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function withTransaction(callback) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function checkDatabase() {
  const rows = await query('SELECT 1 AS ok');
  return rows[0]?.ok === 1;
}
