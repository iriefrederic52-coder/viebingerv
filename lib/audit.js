import { getDb, nowIso } from "@/lib/db";

export function logAudit({ actorId, action, objectType, objectId = null, details = null }) {
  getDb()
    .prepare(
      `INSERT INTO audit_logs (actor_id, action, object_type, object_id, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      actorId || null,
      action,
      objectType,
      objectId,
      details ? JSON.stringify(details) : null,
      nowIso(),
    );
}

export function listAudit(limit = 200) {
  return getDb()
    .prepare(
      `SELECT a.*, u.first_name, u.last_name, u.email
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_id
       ORDER BY a.created_at DESC
       LIMIT ?`,
    )
    .all(limit);
}
