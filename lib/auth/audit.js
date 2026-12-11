import { query } from '@/lib/mysql';

export async function writeAuditEvent({
  actorUserId = null,
  action,
  targetType = null,
  targetId = null,
  metadata = null,
  ipHash = null,
  executor = null,
}) {
  const sql = `INSERT INTO audit_log
    (actor_user_id, action, target_type, target_id, metadata, ip_hash)
   VALUES (?, ?, ?, ?, ?, ?)`;
  const params = [
    actorUserId,
    action,
    targetType,
    targetId,
    metadata ? JSON.stringify(metadata) : null,
    ipHash,
  ];

  if (executor) {
    await executor.execute(sql, params);
    return;
  }
  await query(sql, params);
}
