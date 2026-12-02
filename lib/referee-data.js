import { getDb } from "@/lib/db";

export async function upcomingDesignations(refereeId, limit = 50) {
  return getDb()
    .prepare(
      `SELECT d.*, m.competition, m.home_team, m.away_team, m.venue, m.kickoff_at,
              m.status AS match_status,
              s.status AS score_status, s.id AS score_id
       FROM designations d
       JOIN matches m ON m.id = d.match_id
       LEFT JOIN scores s ON s.designation_id = d.id
       WHERE d.referee_id = ? AND m.status = 'published' AND m.kickoff_at >= ?
       ORDER BY m.kickoff_at ASC LIMIT ?`,
    )
    .all(refereeId, new Date().toISOString(), limit);
}

export async function pastDesignations(refereeId, limit = 60) {
  return getDb()
    .prepare(
      `SELECT d.*, m.competition, m.home_team, m.away_team, m.venue, m.kickoff_at,
              m.status AS match_status,
              s.status AS score_status, s.home_score, s.away_score, s.review_note
       FROM designations d
       JOIN matches m ON m.id = d.match_id
       LEFT JOIN scores s ON s.designation_id = d.id
       WHERE d.referee_id = ? AND m.status = 'published' AND m.kickoff_at < ?
       ORDER BY m.kickoff_at DESC LIMIT ?`,
    )
    .all(refereeId, new Date().toISOString(), limit);
}

export async function getRefereeDesignation(id, refereeId) {
  return getDb()
    .prepare(
      `SELECT d.*, m.id AS match_id, m.competition, m.home_team, m.away_team,
              m.venue, m.kickoff_at, m.status AS match_status, m.notes,
              s.id AS score_id, s.home_score, s.away_score, s.notes AS score_notes,
              s.status AS score_status, s.review_note, s.submitted_at
       FROM designations d
       JOIN matches m ON m.id = d.match_id
       LEFT JOIN scores s ON s.designation_id = d.id
       WHERE d.id = ? AND d.referee_id = ?`,
    )
    .get(id, refereeId);
}

export async function refereeAvailability(refereeId, fromDay) {
  return getDb()
    .prepare(
      `SELECT * FROM referee_availability
       WHERE referee_id = ? AND day >= ?
       ORDER BY day ASC LIMIT 120`,
    )
    .all(refereeId, fromDay);
}

export async function refereeUnread(userId) {
  const db = getDb();
  const notifications = await db
    .prepare("SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL")
    .get(userId);
  const messages = await db
    .prepare(
      `SELECT COUNT(*) AS count FROM messages m
       JOIN conversations c ON c.id = m.conversation_id
       WHERE c.user_id = ? AND m.sender_id <> ? AND m.read_by_user_at IS NULL`,
    )
    .get(userId, userId);
  return {
    notifications: Number(notifications?.count || 0),
    messages: Number(messages?.count || 0),
  };
}
