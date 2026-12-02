"use server";

import { redirect } from "next/navigation";
import { getDb, newId, nowIso } from "@/lib/db";
import {
  authenticate,
  createSession,
  destroyCurrentSession,
  getCurrentSession,
} from "@/lib/auth";
import { hashPassword, randomToken, verifyPassword } from "@/lib/password";
import { logAudit } from "@/lib/audit";
import { notifyAdmins } from "@/lib/notifications";
import { runAction } from "@/lib/action-helpers";
import {
  ActionError,
  choice,
  email as validateEmail,
  password as validatePassword,
  phone as validatePhone,
  text,
} from "@/lib/validation";

function destination(user) {
  if (user.role === "admin") return "/admin";
  if (user.role === "candidate") return "/candidat";
  if (user.membership_status === "active") return "/arbitre";
  return "/compte-en-attente";
}

export async function registerAction(formData) {
  return runAction(formData, "/register", async () => {
    const accountType = choice(
      formData.get("account_type"),
      ["candidate", "referee"],
      "Le type de compte",
    );
    const firstName = text(formData.get("first_name"), {
      min: 2,
      max: 80,
      label: "Le prénom",
    });
    const lastName = text(formData.get("last_name"), {
      min: 2,
      max: 80,
      label: "Le nom",
    });
    const email = validateEmail(formData.get("email"));
    const phone = validatePhone(formData.get("phone"));
    const password = validatePassword(formData.get("password"));
    const confirmation = formData.get("password_confirm");
    if (password !== confirmation) {
      throw new ActionError("Les deux mots de passe ne correspondent pas.");
    }
    if (formData.get("privacy") !== "on") {
      throw new ActionError(
        "Vous devez accepter l’utilisation de vos données pour créer un compte.",
      );
    }

    const db = getDb();
    const existing = await db
      .prepare("SELECT id FROM users WHERE lower(email) = lower(?)")
      .get(email);
    if (existing) {
      throw new ActionError(
        "Un compte existe déjà avec cette adresse. Connectez-vous ou utilisez une autre adresse.",
      );
    }

    const id = newId();
    const role = accountType === "referee" ? "referee" : "candidate";
    const membershipStatus = role === "referee" ? "pending" : "active";
    const now = nowIso();
    await db.prepare(
      `INSERT INTO users
       (id, email, password_hash, first_name, last_name, phone, role,
        membership_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      email,
      hashPassword(password),
      firstName,
      lastName,
      phone,
      role,
      membershipStatus,
      now,
      now,
    );

    await logAudit({
      actorId: id,
      action: "account.create",
      objectType: "user",
      objectId: id,
      details: { role },
    });
    if (role === "referee") {
      await notifyAdmins({
        adminRoles: ["members", "super_admin"],
        type: "account",
        title: "Nouveau compte arbitre à valider",
        body: `${firstName} ${lastName} a créé un compte arbitre. Sa fonction et son grade doivent être vérifiés par la CRA.`,
        link: `/admin/membres?focus=${id}`,
      });
    } else {
      await notifyAdmins({
        adminRoles: ["members", "super_admin"],
        type: "account",
        title: "Nouveau candidat inscrit",
        body: `${firstName} ${lastName} a créé un compte candidat.`,
        link: `/admin/candidatures`,
      });
    }

    await createSession(id);
    redirect(destination({ role, membership_status: membershipStatus }));
  });
}

export async function loginAction(formData) {
  return runAction(formData, "/login", async () => {
    const email = validateEmail(formData.get("email"));
    const password = text(formData.get("password"), {
      max: 200,
      label: "Le mot de passe",
    });
    const db = getDb();
    const cutoff = new Date(Date.now() - 15 * 60000).toISOString();
    const failures = await db
      .prepare(
        "SELECT COUNT(*) AS count FROM login_attempts WHERE email = ? AND success = 0 AND created_at > ?",
      )
      .get(email, cutoff);
    if (Number(failures?.count || 0) >= 8) {
      throw new ActionError(
        "Trop de tentatives. Patientez 15 minutes avant de réessayer.",
      );
    }

    const result = await authenticate(email, password);
    await db
      .prepare(
        "INSERT INTO login_attempts (email, success, created_at) VALUES (?, ?, ?)",
      )
      .run(email, result?.user ? 1 : 0, nowIso());

    if (result?.suspended) {
      throw new ActionError(
        "Ce compte est suspendu. Contactez la CRA pour plus d’informations.",
      );
    }
    if (!result?.user) {
      throw new ActionError("E-mail ou mot de passe incorrect.");
    }
    await createSession(result.user.id);
    redirect(destination(result.user));
  });
}

export async function logoutAction(formData) {
  return runAction(formData, "/", async (session) => {
    if (session) {
      await logAudit({
        actorId: session.user.id,
        action: "account.logout",
        objectType: "user",
        objectId: session.user.id,
      });
    }
    await destroyCurrentSession();
    redirect("/");
  });
}

export async function changePasswordAction(formData) {
  return runAction(formData, "/parametres", async (session) => {
    if (!session) redirect("/login");
    const current = text(formData.get("current_password"), {
      max: 200,
      label: "Le mot de passe actuel",
    });
    const next = validatePassword(formData.get("new_password"));
    const confirmation = formData.get("new_password_confirm");
    if (next !== confirmation) {
      throw new ActionError("Les deux nouveaux mots de passe ne correspondent pas.");
    }
    const db = getDb();
    const row = await db
      .prepare("SELECT password_hash FROM users WHERE id = ?")
      .get(session.user.id);
    if (!row || !verifyPassword(current, row.password_hash)) {
      throw new ActionError("Le mot de passe actuel est incorrect.");
    }
    const csrf = randomToken(24);
    await db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
      hashPassword(next),
      nowIso(),
      session.user.id,
    );
    await db.prepare("UPDATE sessions SET csrf_token = ? WHERE id = ?").run(csrf, session.sessionId);
    await db.prepare("DELETE FROM sessions WHERE user_id = ? AND id <> ?").run(
      session.user.id,
      session.sessionId,
    );
    await logAudit({
      actorId: session.user.id,
      action: "account.password_change",
      objectType: "user",
      objectId: session.user.id,
    });
    return "Votre mot de passe a été modifié. Les autres sessions ont été déconnectées.";
  });
}

export async function currentSessionForPage() {
  return getCurrentSession();
}
