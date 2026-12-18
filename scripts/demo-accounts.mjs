import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';

const password = String(process.env.DEMO_PASSWORD || '');
if (password.length < 8) {
  console.error(
    'Set DEMO_PASSWORD (at least 8 characters) before running:\n' +
      "  DEMO_PASSWORD='your-password' npm run db:demo"
  );
  process.exit(1);
}

const accounts = [
  {
    email: 'demo.passenger@railsync.dev',
    fullName: 'Demo Passenger',
    role: 'passenger',
  },
  {
    email: 'demo.operator@railsync.dev',
    fullName: 'Demo Operator',
    role: 'operator',
  },
  {
    email: 'demo.admin@railsync.dev',
    fullName: 'Demo Admin',
    role: 'admin',
  },
];

const connection = await mysql.createConnection({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'railsync_app',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'railsync',
  ...(process.env.MYSQL_HOST && !['127.0.0.1', 'localhost'].includes(process.env.MYSQL_HOST)
    ? { ssl: { rejectUnauthorized: false } }
    : {}),
});

const passwordHash = await bcrypt.hash(password, 12);
const summary = [];

try {
  for (const account of accounts) {
    const [roles] = await connection.execute(
      'SELECT role_id FROM roles WHERE slug = ? LIMIT 1',
      [account.role]
    );
    if (!roles.length) {
      throw new Error(`Role "${account.role}" is missing. Run npm run db:setup first.`);
    }
    const roleId = roles[0].role_id;

    const [existing] = await connection.execute(
      'SELECT user_id FROM users WHERE email = ? LIMIT 1',
      [account.email]
    );

    if (existing.length) {
      await connection.execute(
        'UPDATE users SET password_hash = ?, role_id = ?, full_name = ? WHERE user_id = ?',
        [passwordHash, roleId, account.fullName, existing[0].user_id]
      );
      summary.push({ ...account, created: false });
    } else {
      const userId = randomUUID();
      await connection.execute(
        'INSERT INTO users (user_id, role_id, email, full_name, password_hash) VALUES (?, ?, ?, ?, ?)',
        [userId, roleId, account.email, account.fullName, passwordHash]
      );
      summary.push({ ...account, created: true });
    }

    // Demo credentials are reset deliberately; clear any stale sessions.
    await connection.execute(
      'DELETE FROM auth_sessions WHERE user_id IN (SELECT user_id FROM users WHERE email = ?)',
      [account.email]
    );
  }

  console.log('Demo accounts ready (password from DEMO_PASSWORD):');
  for (const entry of summary) {
    console.log(`  ${entry.role.padEnd(9)} ${entry.email}  (${entry.created ? 'created' : 'updated'})`);
  }
} finally {
  await connection.end();
}
