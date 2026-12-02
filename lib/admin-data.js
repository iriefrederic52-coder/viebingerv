import { getDb } from "@/lib/db";

export async function adminStats() {
  const db = getDb();
  const one = async (sql, ...args) =>
    Number((await db.prepare(sql).get(...args))?.count || 0);
  const [
    pendingApplications,
    pendingReferees,
    pendingScores,
    draftMatches,
    upcomingMatches,
    newContacts,
    openConversations,
  ] = await Promise.all([
    one("SELECT COUNT(*) AS count FROM applications WHERE status = 'pending'"),
    one(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'referee' AND membership_status = 'pending'",
    ),
    one("SELECT COUNT(*) AS count FROM scores WHERE status = 'pending'"),
    one("SELECT COUNT(*) AS count FROM matches WHERE status = 'draft'"),
    one(
      "SELECT COUNT(*) AS count FROM matches WHERE status = 'published' AND kickoff_at >= ?",
      new Date().toISOString(),
    ),
    one("SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'new'"),
    one("SELECT COUNT(*) AS count FROM conversations WHERE status = 'open'"),
  ]);
  return {
    pendingApplications,
    pendingReferees,
    pendingScores,
    draftMatches,
    upcomingMatches,
    newContacts,
    openConversations,
  };
}

export async function listAdminMatches(status = null) {
  const db = getDb();
  const base = `SELECT m.*,
      (SELECT COUNT(*) FROM designations d WHERE d.match_id = m.id) AS designation_count,
      (SELECT COUNT(*) FROM designations d WHERE d.match_id = m.id AND d.status = 'pending') AS pending_count
    FROM matches m`;
  if (status && ["draft", "published", "cancelled"].includes(status)) {
    return db
      .prepare(`${base} WHERE m.status = ? ORDER BY m.kickoff_at DESC LIMIT 200`)
      .all(status);
  }
  return db.prepare(`${base} ORDER BY m.kickoff_at DESC LIMIT 200`).all();
}

export async function getAdminMatch(id) {
  const db = getDb();
  const match = await db.prepare("SELECT * FROM matches WHERE id = ?").get(id);
  if (!match) return null;
  const designations = await db
    .prepare(
      `SELECT d.*, u.first_name, u.last_name, u.email, u.referee_function,
              u.grade, u.membership_status,
              s.id AS score_id, s.home_score, s.away_score, s.status AS score_status,
              s.review_note AS score_review_note
       FROM designations d
       JOIN users u ON u.id = d.referee_id
       LEFT JOIN scores s ON s.designation_id = d.id
       WHERE d.match_id = ?
       ORDER BY d.referee_role ASC, d.created_at ASC`,
    )
    .all(id);
  return { match, designations };
}

export async function listActiveReferees() {
  return getDb()
    .prepare(
      `SELECT id, first_name, last_name, email, referee_function, grade, phone
       FROM users
       WHERE role = 'referee' AND membership_status = 'active'
       ORDER BY last_name, first_name`,
    )
    .all();
}

export async function listAdminApplications(status = null) {
  const db = getDb();
  const base = `SELECT a.*, u.first_name, u.last_name, u.email, u.phone,
      d.original_name AS document_name, d.mime AS document_mime
    FROM applications a
    JOIN users u ON u.id = a.user_id
    LEFT JOIN documents d ON d.id = a.document_id`;
  if (status && ["pending", "accepted", "rejected"].includes(status)) {
    return db
      .prepare(`${base} WHERE a.status = ? ORDER BY a.updated_at DESC LIMIT 200`)
      .all(status);
  }
  return db.prepare(`${base} ORDER BY a.updated_at DESC LIMIT 200`).all();
}

export async function listMembers({ role = null, status = null, search = null } = {}) {
  const db = getDb();
  const clauses = [];
  const params = [];
  if (role && ["referee", "candidate", "admin"].includes(role)) {
    clauses.push("role = ?");
    params.push(role);
  }
  if (status && ["pending", "active", "suspended"].includes(status)) {
    clauses.push("membership_status = ?");
    params.push(status);
  }
  if (search) {
    clauses.push("(first_name ILIKE ? OR last_name ILIKE ? OR email ILIKE ?)");
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  return db
    .prepare(
      `SELECT * FROM users ${where}
       ORDER BY CASE role WHEN 'admin' THEN 0 WHEN 'referee' THEN 1 ELSE 2 END,
                last_name, first_name
       LIMIT 400`,
    )
    .all(...params);
}

export async function listAdminScores(status = null) {
  const db = getDb();
  const base = `SELECT s.*, m.competition, m.home_team, m.away_team, m.venue,
      m.kickoff_at, m.status AS match_status,
      u.first_name, u.last_name, u.email,
      d.referee_role
    FROM scores s
    JOIN designations d ON d.id = s.designation_id
    JOIN matches m ON m.id = d.match_id
    JOIN users u ON u.id = s.referee_id`;
  if (status && ["pending", "approved", "rejected"].includes(status)) {
    return db
      .prepare(`${base} WHERE s.status = ? ORDER BY s.submitted_at DESC LIMIT 200`)
      .all(status);
  }
  return db.prepare(`${base} ORDER BY s.submitted_at DESC LIMIT 200`).all();
}

export async function listAdminConversations(categories) {
  if (!Array.isArray(categories) || categories.length === 0) return [];
  const placeholders = categories.map(() => "?").join(",");
  return getDb()
    .prepare(
      `SELECT c.*, u.first_name, u.last_name, u.email, u.role,
        (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_body,
        (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id = c.user_id AND m.read_by_admin_at IS NULL) AS unread
       FROM conversations c
       JOIN users u ON u.id = c.user_id
       WHERE c.category IN (${placeholders})
       ORDER BY c.updated_at DESC LIMIT 200`,
    )
    .all(...categories);
}

export async function getAdminConversation(id) {
  const db = getDb();
  const conversation = await db
    .prepare(
      `SELECT c.*, u.first_name, u.last_name, u.email, u.role, u.membership_status
       FROM conversations c JOIN users u ON u.id = c.user_id
       WHERE c.id = ?`,
    )
    .get(id);
  if (!conversation) return null;
  const messages = await db
    .prepare(
      `SELECT m.*, u.first_name, u.last_name, u.role
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = ? ORDER BY m.created_at ASC`,
    )
    .all(id);
  return { conversation, messages };
}

export async function listAdminNews() {
  return getDb()
    .prepare("SELECT * FROM news ORDER BY created_at DESC LIMIT 200")
    .all();
}

export async function listAdminEvents() {
  return getDb()
    .prepare("SELECT * FROM events ORDER BY starts_at DESC LIMIT 200")
    .all();
}

export async function listAdminGallery() {
  return getDb()
    .prepare("SELECT * FROM gallery_items ORDER BY created_at DESC LIMIT 200")
    .all();
}

export async function listAdminPartners() {
  return getDb()
    .prepare("SELECT * FROM partners ORDER BY name ASC LIMIT 200")
    .all();
}

export async function listAdminAnnouncements() {
  return getDb()
    .prepare("SELECT * FROM announcements ORDER BY created_at DESC LIMIT 200")
    .all();
}

export async function listAdminContacts(status = null) {
  const db = getDb();
  if (status && ["new", "read", "archived"].includes(status)) {
    return db
      .prepare(
        "SELECT * FROM contact_messages WHERE status = ? ORDER BY created_at DESC LIMIT 300",
      )
      .all(status);
  }
  return db
    .prepare("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 300")
    .all();
}

export async function countConversationsByCategory(categories) {
  if (!categories.length) return 0;
  const placeholders = categories.map(() => "?").join(",");
  return Number(
    (await getDb()
      .prepare(
        `SELECT COUNT(*) AS count FROM conversations
         WHERE status = 'open' AND category IN (${placeholders})`,
      )
      .get(...categories))?.count || 0,
  );
}
