import { randomUUID } from 'node:crypto';
import { query } from '@/lib/mysql';

const PUBLIC_USER_FIELDS = `u.user_id, u.email, u.full_name, u.created_at,
  r.slug AS role, r.name AS role_name`;

function mapUser(row) {
  if (!row) return null;
  return {
    userId: row.user_id,
    email: row.email,
    fullName: row.full_name,
    createdAt: row.created_at,
    role: row.role,
    roleName: row.role_name,
  };
}

export async function findUserByEmail(email) {
  const rows = await query(
    `SELECT u.user_id, u.email, u.full_name, u.password_hash, u.created_at,
            r.slug AS role, r.name AS role_name
       FROM users u
       JOIN roles r ON r.role_id = u.role_id
      WHERE u.email = ?
      LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

export async function getUserById(userId) {
  const rows = await query(
    `SELECT ${PUBLIC_USER_FIELDS}
       FROM users u
       JOIN roles r ON r.role_id = u.role_id
      WHERE u.user_id = ?
      LIMIT 1`,
    [userId]
  );
  return mapUser(rows[0]);
}

export async function createUser({ email, fullName, passwordHash }) {
  const userId = randomUUID();
  await query(
    `INSERT INTO users (user_id, role_id, email, full_name, password_hash)
     SELECT ?, role_id, ?, ?, ?
       FROM roles WHERE slug = 'passenger' LIMIT 1`,
    [userId, email, fullName, passwordHash]
  );
  return getUserById(userId);
}

export async function getRoleBySlug(slug) {
  const rows = await query('SELECT role_id, slug, name FROM roles WHERE slug = ? LIMIT 1', [slug]);
  return rows[0] || null;
}

export async function countAdmins() {
  const rows = await query(
    `SELECT COUNT(*) AS total
       FROM users u
       JOIN roles r ON r.role_id = u.role_id
      WHERE r.slug = 'admin'`
  );
  return Number(rows[0]?.total || 0);
}

export async function updateUserRole(userId, roleSlug) {
  const role = await getRoleBySlug(roleSlug);
  if (!role) return null;

  const current = await query(
    `SELECT u.user_id, r.slug AS role
       FROM users u JOIN roles r ON r.role_id = u.role_id
      WHERE u.user_id = ? LIMIT 1`,
    [userId]
  );
  if (!current.length) return null;

  await query('UPDATE users SET role_id = ? WHERE user_id = ?', [role.role_id, userId]);
  return { previousRole: current[0].role, role: role.slug, userId };
}

export async function listUsers({ search = '', limit = 50, offset = 0 } = {}) {
  const term = `%${String(search).trim()}%`;
  const rows = await query(
    `SELECT ${PUBLIC_USER_FIELDS}, COUNT(*) OVER() AS total_count
       FROM users u
       JOIN roles r ON r.role_id = u.role_id
      WHERE (? = '' OR u.email LIKE ? OR u.full_name LIKE ?)
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?`,
    [search, term, term, Number(limit), Number(offset)]
  );

  return {
    users: rows.map(mapUser),
    total: rows.length ? Number(rows[0].total_count) : 0,
  };
}

export async function listAuditEvents({ limit = 50, offset = 0 } = {}) {
  const rows = await query(
    `SELECT a.audit_id, a.action, a.target_type, a.target_id, a.metadata,
            a.created_at, COALESCE(u.email, 'system') AS actor_email
       FROM audit_log a
       LEFT JOIN users u ON u.user_id = a.actor_user_id
      ORDER BY a.created_at DESC
      LIMIT ? OFFSET ?`,
    [Number(limit), Number(offset)]
  );
  return rows;
}
