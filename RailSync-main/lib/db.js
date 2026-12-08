import mysql from 'mysql2/promise';

const globalForMysql = globalThis;

function createPool() {
  return mysql.createPool({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'railsync',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  });
}

export function getPool() {
  if (!globalForMysql.__railsyncMysqlPool) {
    globalForMysql.__railsyncMysqlPool = createPool();
  }
  return globalForMysql.__railsyncMysqlPool;
}

export async function query(sql, params = []) {
  const pool = getPool();
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function checkDbHealth() {
  try {
    const pool = getPool();
    await pool.query('SELECT 1');
    return { connected: true, engine: 'mysql', database: process.env.MYSQL_DATABASE || 'railsync' };
  } catch (error) {
    return {
      connected: false,
      engine: 'mysql',
      database: process.env.MYSQL_DATABASE || 'railsync',
      error: error.code || error.message,
    };
  }
}
