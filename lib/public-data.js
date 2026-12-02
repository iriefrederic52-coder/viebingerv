import { getDb } from "@/lib/db";

export async function listPublishedNews(limit = 20) {
  return getDb()
    .prepare(
      `SELECT n.*, d.visibility AS image_visibility
       FROM news n
       LEFT JOIN documents d ON d.id = n.image_id
       WHERE n.status = 'published'
       ORDER BY n.published_at DESC, n.created_at DESC
       LIMIT ?`,
    )
    .all(limit);
}

export async function getPublishedNewsBySlug(slug) {
  return getDb()
    .prepare(
      `SELECT n.* FROM news n
       WHERE n.slug = ? AND n.status = 'published'`,
    )
    .get(slug);
}

export async function listPublishedEvents({ upcomingOnly = true, limit = 50 } = {}) {
  const db = getDb();
  if (upcomingOnly) {
    return db
      .prepare(
        `SELECT * FROM events
         WHERE status = 'published' AND starts_at >= ?
         ORDER BY starts_at ASC LIMIT ?`,
      )
      .all(new Date().toISOString(), limit);
  }
  return db
    .prepare(
      `SELECT * FROM events WHERE status = 'published'
       ORDER BY starts_at DESC LIMIT ?`,
    )
    .all(limit);
}

export async function listPublishedGallery(limit = 60) {
  return getDb()
    .prepare(
      `SELECT g.* FROM gallery_items g
       WHERE g.status = 'published'
       ORDER BY g.created_at DESC LIMIT ?`,
    )
    .all(limit);
}

export async function listPublishedPartners() {
  return getDb()
    .prepare(
      `SELECT * FROM partners WHERE status = 'published'
       ORDER BY name ASC`,
    )
    .all();
}

export async function listApprovedResults(limit = 50) {
  return getDb()
    .prepare(
      `SELECT s.id, s.home_score, s.away_score, s.reviewed_at,
              m.competition, m.home_team, m.away_team, m.venue, m.kickoff_at
       FROM scores s
       JOIN designations d ON d.id = s.designation_id
       JOIN matches m ON m.id = d.match_id
       WHERE s.status = 'approved' AND m.status = 'published'
       ORDER BY m.kickoff_at DESC
       LIMIT ?`,
    )
    .all(limit);
}
