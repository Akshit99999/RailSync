import { query } from '@/lib/mysql';

export async function writeAuditEvent({
  actorUserId = null,
  action,
  targetType = null,
  targetId = null,
  metadata = null,
  ipHash = null,
}) {
  await query(
    `INSERT INTO audit_log
      (actor_user_id, action, target_type, target_id, metadata, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      actorUserId,
      action,
      targetType,
      targetId,
      metadata ? JSON.stringify(metadata) : null,
      ipHash,
    ]
  );
}
