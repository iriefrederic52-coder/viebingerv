import { getDb, newId, nowIso } from "./db.js";

export async function notifyUser({
  userId,
  type,
  title,
  body,
  link = null,
  dedupeKey = null,
}) {
  if (!userId) return null;
  const id = newId();
  const row = await getDb()
    .prepare(
      `INSERT INTO notifications
       (id, user_id, type, title, body, link, dedupe_key, channel, external_status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'in_app', 'not_configured', ?)
       ON CONFLICT (dedupe_key) DO NOTHING
       RETURNING id`,
    )
    .get(id, userId, type, title, body, link, dedupeKey, nowIso());
  return row?.id || null;
}

export async function notifyAdmins({
  adminRoles,
  type,
  title,
  body,
  link = null,
  dedupeKey = null,
}) {
  if (!adminRoles?.length) return 0;
  const placeholders = adminRoles.map(() => "?").join(",");
  const admins = await getDb()
    .prepare(
      `SELECT id FROM users
       WHERE role = 'admin' AND membership_status = 'active'
         AND admin_role IN (${placeholders})`,
    )
    .all(...adminRoles);
  let count = 0;
  for (const admin of admins) {
    const created = await notifyUser({
      userId: admin.id,
      type,
      title,
      body,
      link,
      dedupeKey: dedupeKey ? `${dedupeKey}:${admin.id}` : null,
    });
    if (created) count += 1;
  }
  return count;
}

export async function unreadCount(userId) {
  const row = await getDb()
    .prepare("SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL")
    .get(userId);
  return Number(row?.count || 0);
}

export async function listNotifications(userId, limit = 100) {
  return getDb()
    .prepare(
      `SELECT * FROM notifications WHERE user_id = ?
       ORDER BY created_at DESC LIMIT ?`,
    )
    .all(userId, limit);
}

export async function markNotificationRead(userId, notificationId) {
  await getDb()
    .prepare(
      "UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL",
    )
    .run(nowIso(), notificationId, userId);
}

export async function markAllNotificationsRead(userId) {
  await getDb()
    .prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL")
    .run(nowIso(), userId);
}

export async function createReminders() {
  const db = getDb();
  const now = new Date();
  const horizon = new Date(now.getTime() + 72 * 36e5).toISOString();
  const rows = await db
    .prepare(
      `SELECT d.id, d.referee_id, m.id AS match_id, m.competition, m.home_team,
              m.away_team, m.kickoff_at, m.venue, d.referee_role
       FROM designations d
       JOIN matches m ON m.id = d.match_id
       WHERE m.status = 'published'
         AND d.status = 'pending'
         AND m.kickoff_at > ?
         AND m.kickoff_at <= ?`,
    )
    .all(now.toISOString(), horizon);

  let created = 0;
  for (const row of rows) {
    const notification = await notifyUser({
      userId: row.referee_id,
      type: "reminder",
      title: "Réponse attendue pour votre désignation",
      body: `Votre réponse est toujours attendue pour ${row.home_team} – ${row.away_team} (${row.competition}). Confirmez votre participation ou signalez votre indisponibilité.`,
      link: `/arbitre/designations/${row.id}`,
      dedupeKey: `reminder:${row.id}`,
    });
    if (notification) created += 1;
  }
  return { inspected: rows.length, created };
}
