import mysql from 'mysql2/promise';

const [emailArg, roleArg] = process.argv.slice(2);
const allowedRoles = ['passenger', 'operator', 'admin'];

if (!emailArg || !allowedRoles.includes(roleArg)) {
  console.error('Usage: npm run db:set-role -- user@example.com passenger|operator|admin');
  process.exit(1);
}

const connection = await mysql.createConnection({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'railsync_app',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'railsync',
});

try {
  const [users] = await connection.execute(
    'SELECT user_id, email, role_id FROM users WHERE email = ? LIMIT 1',
    [emailArg.trim().toLowerCase()]
  );
  if (!users.length) {
    console.error(`No user found for ${emailArg}`);
    process.exit(1);
  }

  const [roles] = await connection.execute('SELECT role_id FROM roles WHERE slug = ? LIMIT 1', [roleArg]);
  if (!roles.length) {
    console.error(`Unknown role: ${roleArg}`);
    process.exit(1);
  }

  await connection.execute('UPDATE users SET role_id = ? WHERE user_id = ?', [
    roles[0].role_id,
    users[0].user_id,
  ]);
  await connection.execute(
    'INSERT INTO audit_log (actor_user_id, action, target_type, target_id, metadata) VALUES (NULL, ?, ?, ?, ?)',
    ['admin.role.set.script', 'user', users[0].user_id, JSON.stringify({ role: roleArg })]
  );
  console.log(`Updated ${users[0].email} to ${roleArg}.`);
} finally {
  await connection.end();
}
