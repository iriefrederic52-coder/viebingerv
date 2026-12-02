import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, newId, nowIso } from "@/lib/db";
import { hashToken, randomToken, verifyPassword } from "@/lib/password";
import { can, isAdmin } from "@/lib/permissions";

export const SESSION_COOKIE = "cra_session";
const SESSION_DAYS = 7;

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    first_name: row.first_name,
    last_name: row.last_name,
    phone: row.phone,
    role: row.role,
    admin_role: row.admin_role,
    membership_status: row.membership_status,
    referee_function: row.referee_function,
    grade: row.grade,
    grade_note: row.grade_note,
    created_at: row.created_at,
    csrf_token: row.csrf_token,
  };
}

export async function getCurrentSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = getDb();
  const row = await db
    .prepare(
      `SELECT u.*, s.id AS session_id, s.csrf_token, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(hashToken(token), nowIso());
  if (!row) return null;
  return {
    sessionId: row.session_id,
    expiresAt: row.expires_at,
    user: publicUser(row),
  };
}

export async function getCurrentUser() {
  const session = await getCurrentSession();
  return session?.user ?? null;
}

export async function getCsrfToken() {
  const session = await getCurrentSession();
  return session?.user.csrf_token ?? "";
}

export async function createSession(userId) {
  const db = getDb();
  const token = randomToken(32);
  const csrfToken = randomToken(24);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    null;
  const userAgent = headerStore.get("user-agent")?.slice(0, 300) || null;

  await db
    .prepare(
      `INSERT INTO sessions (id, token_hash, user_id, csrf_token, ip, user_agent, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(newId(), hashToken(token), userId, csrfToken, ip, userAgent, nowIso(), expires);

  await db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(nowIso());

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function destroyCurrentSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await getDb()
      .prepare("DELETE FROM sessions WHERE token_hash = ?")
      .run(hashToken(token));
  }
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function authenticate(email, password) {
  const db = getDb();
  const row = await db
    .prepare("SELECT * FROM users WHERE lower(email) = lower(?)")
    .get(email);
  if (!row || !verifyPassword(password, row.password_hash)) return null;
  if (row.membership_status === "suspended") return { suspended: true };
  await db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(nowIso(), row.id);
  return { user: publicUser(row) };
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireReferee() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");
  if (user.role === "candidate") redirect("/candidat");
  if (user.membership_status !== "active") redirect("/compte-en-attente");
  return user;
}

export async function requireCandidate() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");
  if (user.role === "referee") redirect("/arbitre");
  return user;
}

export async function requireAdmin(permission = null) {
  const user = await requireUser();
  if (!isAdmin(user)) redirect("/acces-refuse");
  if (permission && !can(user, permission)) redirect("/acces-refuse");
  return user;
}

export async function requireSuperAdmin() {
  return requireAdmin("audit:read");
}
