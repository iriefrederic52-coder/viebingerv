"use server";

import { redirect } from "next/navigation";
import { getDb, newId, nowIso, transaction } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { notifyAdmins, notifyUser } from "@/lib/notifications";
import { saveUpload } from "@/lib/uploads";
import { runAction } from "@/lib/action-helpers";
import { can } from "@/lib/permissions";
import { parseLocalDateTime } from "@/lib/dates";
import {
  ActionError,
  choice,
  integerInRange,
  optionalText,
  text,
} from "@/lib/validation";

function requirePermission(user, permission) {
  if (!can(user, permission)) {
    throw new ActionError("Vous n’avez pas l’autorisation d’effectuer cette action.");
  }
}

function localDateTime(value, label) {
  const clean = text(value, { min: 16, max: 16, label });
  const date = parseLocalDateTime(clean);
  if (!date) throw new ActionError(`${label} n’est pas valide.`);
  return date.toISOString();
}

function safeWebsite(value) {
  const clean = optionalText(value, { max: 300, label: "Le site web" });
  if (!clean) return null;
  try {
    const url = new URL(clean);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("protocol");
    return url.toString();
  } catch {
    throw new ActionError("Le site web doit commencer par http:// ou https://.");
  }
}

function statusChoice(value, allowed) {
  const clean = optionalText(value, { max: 20, label: "Le statut" });
  if (!clean) return "draft";
  return choice(clean, allowed, "Le statut");
}

async function maybeUploadPublicImage(formData, ownerId) {
  const file = formData.get("image");
  if (!file || typeof file === "string" || !file.size) return null;
  const upload = await saveUpload({
    file,
    ownerId,
    purpose: "public_image",
    visibility: "public",
  });
  return upload.id;
}

function uniqueSlug(base, currentId = null) {
  const db = getDb();
  let slug = base || `article-${Date.now()}`;
  let attempt = 1;
  for (;;) {
    const row = db
      .prepare("SELECT id FROM news WHERE slug = ? AND (? IS NULL OR id <> ?)")
      .get(slug, currentId, currentId);
    if (!row) return slug;
    attempt += 1;
    slug = `${base}-${attempt}`;
  }
}

/* ————————— Matchs et désignations ————————— */

export async function saveMatchAction(formData) {
  return runAction(formData, "/admin/designations", async () => {
    const user = await requireAdmin("designations:write");
    requirePermission(user, "designations:write");
    const matchId = optionalText(formData.get("match_id"), { max: 80, label: "Le match" });
    const competition = text(formData.get("competition"), {
      min: 2,
      max: 120,
      label: "La compétition",
    });
    const homeTeam = text(formData.get("home_team"), {
      min: 2,
      max: 120,
      label: "L’équipe recevante",
    });
    const awayTeam = text(formData.get("away_team"), {
      min: 2,
      max: 120,
      label: "L’équipe visiteuse",
    });
    if (homeTeam.toLowerCase() === awayTeam.toLowerCase()) {
      throw new ActionError("Les deux équipes doivent être différentes.");
    }
    const venue = text(formData.get("venue"), {
      min: 2,
      max: 160,
      label: "Le lieu",
    });
    const kickoffAt = localDateTime(formData.get("kickoff_at"), "La date et l’heure");
    const notes = optionalText(formData.get("notes"), {
      max: 2000,
      label: "Les consignes",
    });
    const db = getDb();
    const now = nowIso();
    let id = matchId;

    if (matchId) {
      const existing = db.prepare("SELECT * FROM matches WHERE id = ?").get(matchId);
      if (!existing) throw new ActionError("Ce match n’existe pas.");
      db.prepare(
        `UPDATE matches SET competition = ?, home_team = ?, away_team = ?, venue = ?,
           kickoff_at = ?, notes = ?, updated_at = ? WHERE id = ?`,
      ).run(competition, homeTeam, awayTeam, venue, kickoffAt, notes, now, matchId);
      logAudit({
        actorId: user.id,
        action: "match.update",
        objectType: "match",
        objectId: matchId,
      });
      return "La rencontre a été mise à jour.";
    }

    id = newId();
    db.prepare(
      `INSERT INTO matches
       (id, competition, home_team, away_team, venue, kickoff_at, status, notes,
        created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?)`,
    ).run(id, competition, homeTeam, awayTeam, venue, kickoffAt, notes, user.id, now, now);
    logAudit({
      actorId: user.id,
      action: "match.create",
      objectType: "match",
      objectId: id,
    });
    redirect(`/admin/designations/${id}?ok=${encodeURIComponent("Rencontre créée en brouillon. Ajoutez les arbitres puis publiez.")}`);
  });
}

export async function publishMatchAction(formData) {
  return runAction(formData, "/admin/designations", async () => {
    const user = await requireAdmin("designations:publish");
    requirePermission(user, "designations:publish");
    const matchId = text(formData.get("match_id"), {
      min: 8,
      max: 80,
      label: "La rencontre",
    });
    const db = getDb();
    const match = db.prepare("SELECT * FROM matches WHERE id = ?").get(matchId);
    if (!match) throw new ActionError("Cette rencontre n’existe pas.");
    if (match.status === "published") {
      throw new ActionError("Cette rencontre est déjà publiée.");
    }
    if (match.status === "cancelled") {
      throw new ActionError("Cette rencontre est annulée et ne peut plus être publiée.");
    }
    const designations = db
      .prepare("SELECT * FROM designations WHERE match_id = ?")
      .all(matchId);
    if (!designations.length) {
      throw new ActionError(
        "Ajoutez au moins un arbitre avant de publier la désignation.",
      );
    }
    const now = nowIso();
    db.prepare(
      "UPDATE matches SET status = 'published', published_at = ?, updated_at = ? WHERE id = ?",
    ).run(now, now, matchId);
    let notified = 0;
    for (const designation of designations) {
      if (designation.status === "replaced") continue;
      db.prepare("UPDATE designations SET notified_at = ?, updated_at = ? WHERE id = ?").run(
        now,
        now,
        designation.id,
      );
      const created = notifyUser({
        userId: designation.referee_id,
        type: "designation",
        title: "Nouvelle désignation publiée",
        body: `Vous êtes désigné pour ${match.home_team} – ${match.away_team} (${match.competition}). Confirmez votre participation ou signalez une indisponibilité.`,
        link: `/arbitre/designations/${designation.id}`,
        dedupeKey: `designation-published:${designation.id}`,
      });
      if (created) notified += 1;
    }
    logAudit({
      actorId: user.id,
      action: "match.publish",
      objectType: "match",
      objectId: matchId,
      details: { notified },
    });
    return `La désignation est publiée. ${notified} arbitre${notified > 1 ? "s ont" : " a"} été notifié${notified > 1 ? "s" : ""}.`;
  });
}

export async function cancelMatchAction(formData) {
  return runAction(formData, "/admin/designations", async () => {
    const user = await requireAdmin("designations:publish");
    requirePermission(user, "designations:publish");
    const matchId = text(formData.get("match_id"), {
      min: 8,
      max: 80,
      label: "La rencontre",
    });
    const db = getDb();
    const match = db.prepare("SELECT * FROM matches WHERE id = ?").get(matchId);
    if (!match) throw new ActionError("Cette rencontre n’existe pas.");
    db.prepare("UPDATE matches SET status = 'cancelled', updated_at = ? WHERE id = ?").run(
      nowIso(),
      matchId,
    );
    const designations = db
      .prepare("SELECT referee_id FROM designations WHERE match_id = ? AND status <> 'replaced'")
      .all(matchId);
    for (const row of designations) {
      notifyUser({
        userId: row.referee_id,
        type: "designation",
        title: "Rencontre annulée",
        body: `La rencontre ${match.home_team} – ${match.away_team} (${match.competition}) a été annulée par la CRA.`,
        link: "/arbitre/designations",
        dedupeKey: `match-cancelled:${matchId}:${row.referee_id}`,
      });
    }
    logAudit({
      actorId: user.id,
      action: "match.cancel",
      objectType: "match",
      objectId: matchId,
    });
    return "La rencontre a été annulée. Les arbitres concernés ont été notifiés.";
  });
}

export async function addDesignationAction(formData) {
  return runAction(formData, "/admin/designations", async () => {
    const user = await requireAdmin("designations:write");
    requirePermission(user, "designations:write");
    const matchId = text(formData.get("match_id"), {
      min: 8,
      max: 80,
      label: "La rencontre",
    });
    const refereeId = text(formData.get("referee_id"), {
      min: 8,
      max: 80,
      label: "L’arbitre",
    });
    const role = choice(
      formData.get("referee_role"),
      ["central", "assistant"],
      "La fonction",
    );
    const db = getDb();
    const match = db.prepare("SELECT * FROM matches WHERE id = ?").get(matchId);
    if (!match) throw new ActionError("Cette rencontre n’existe pas.");
    if (match.status === "cancelled") {
      throw new ActionError("Cette rencontre est annulée.");
    }
    const referee = db
      .prepare("SELECT * FROM users WHERE id = ? AND role = 'referee'")
      .get(refereeId);
    if (!referee) throw new ActionError("Cet arbitre est introuvable.");
    if (referee.membership_status !== "active") {
      throw new ActionError(
        "Ce compte arbitre n’est pas validé. Un responsable des membres doit d’abord l’activer.",
      );
    }
    const duplicate = db
      .prepare("SELECT id FROM designations WHERE match_id = ? AND referee_id = ?")
      .get(matchId, refereeId);
    if (duplicate) {
      throw new ActionError("Cet arbitre est déjà désigné pour cette rencontre.");
    }
    const now = nowIso();
    const id = newId();
    db.prepare(
      `INSERT INTO designations
       (id, match_id, referee_id, referee_role, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`,
    ).run(id, matchId, refereeId, role, user.id, now, now);
    if (match.status === "published") {
      db.prepare("UPDATE designations SET notified_at = ? WHERE id = ?").run(now, id);
      notifyUser({
        userId: refereeId,
        type: "designation",
        title: "Nouvelle désignation",
        body: `Vous êtes désigné pour ${match.home_team} – ${match.away_team} (${match.competition}). Merci de confirmer votre participation.`,
        link: `/arbitre/designations/${id}`,
        dedupeKey: `designation-published:${id}`,
      });
    }
    logAudit({
      actorId: user.id,
      action: "designation.create",
      objectType: "designation",
      objectId: id,
      details: { matchId, refereeId, role },
    });
    return "L’arbitre a été ajouté à la rencontre.";
  });
}

export async function removeDesignationAction(formData) {
  return runAction(formData, "/admin/designations", async () => {
    const user = await requireAdmin("designations:write");
    requirePermission(user, "designations:write");
    const designationId = text(formData.get("designation_id"), {
      min: 8,
      max: 80,
      label: "La désignation",
    });
    const db = getDb();
    const designation = db
      .prepare(
        `SELECT d.*, m.status AS match_status, m.home_team, m.away_team
         FROM designations d JOIN matches m ON m.id = d.match_id
         WHERE d.id = ?`,
      )
      .get(designationId);
    if (!designation) throw new ActionError("Cette désignation est introuvable.");
    if (designation.match_status === "published") {
      throw new ActionError(
        "La rencontre est publiée : utilisez le remplacement plutôt que la suppression.",
      );
    }
    if (designation.score_id) {
      throw new ActionError("Un score existe pour cette désignation.");
    }
    db.prepare("DELETE FROM designations WHERE id = ?").run(designationId);
    logAudit({
      actorId: user.id,
      action: "designation.remove",
      objectType: "designation",
      objectId: designationId,
    });
    return "La désignation a été retirée.";
  });
}

export async function replaceDesignationAction(formData) {
  return runAction(formData, "/admin/designations", async () => {
    const user = await requireAdmin("designations:write");
    requirePermission(user, "designations:write");
    const designationId = text(formData.get("designation_id"), {
      min: 8,
      max: 80,
      label: "La désignation",
    });
    const refereeId = text(formData.get("referee_id"), {
      min: 8,
      max: 80,
      label: "Le remplaçant",
    });
    const db = getDb();
    const designation = db
      .prepare(
        `SELECT d.*, m.status AS match_status, m.home_team, m.away_team,
                m.competition, m.kickoff_at
         FROM designations d JOIN matches m ON m.id = d.match_id
         WHERE d.id = ?`,
      )
      .get(designationId);
    if (!designation) throw new ActionError("Cette désignation est introuvable.");
    if (designation.match_status !== "published") {
      throw new ActionError(
        "Le remplacement ne s’applique qu’à une rencontre déjà publiée.",
      );
    }
    if (designation.status === "replaced") {
      throw new ActionError("Cette désignation a déjà été remplacée.");
    }
    if (designation.referee_id === refereeId) {
      throw new ActionError("Choisissez un autre arbitre que l’arbitre initial.");
    }
    const referee = db
      .prepare("SELECT * FROM users WHERE id = ? AND role = 'referee'")
      .get(refereeId);
    if (!referee || referee.membership_status !== "active") {
      throw new ActionError("Le remplaçant doit être un arbitre au compte validé.");
    }
    const duplicate = db
      .prepare("SELECT id FROM designations WHERE match_id = ? AND referee_id = ?")
      .get(designation.match_id, refereeId);
    if (duplicate) {
      throw new ActionError("Cet arbitre est déjà désigné pour cette rencontre.");
    }
    const now = nowIso();
    const newDesignationId = newId();
    transaction(() => {
      db.prepare(
        "UPDATE designations SET status = 'replaced', updated_at = ? WHERE id = ?",
      ).run(now, designationId);
      db.prepare(
        `INSERT INTO designations
         (id, match_id, referee_id, referee_role, status, replacement_for_id,
          notified_at, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)`,
      ).run(
        newDesignationId,
        designation.match_id,
        refereeId,
        designation.referee_role,
        designationId,
        now,
        user.id,
        now,
        now,
      );
    });
    notifyUser({
      userId: refereeId,
      type: "designation",
      title: "Remplacement sur une rencontre",
      body: `Vous êtes désigné en remplacement pour ${designation.home_team} – ${designation.away_team} (${designation.competition}). Confirmez votre participation.`,
      link: `/arbitre/designations/${newDesignationId}`,
      dedupeKey: `designation-published:${newDesignationId}`,
    });
    logAudit({
      actorId: user.id,
      action: "designation.replace",
      objectType: "designation",
      objectId: designationId,
      details: { replacementId: newDesignationId, refereeId },
    });
    return "Le remplacement a été enregistré. Le nouvel arbitre est notifié et doit confirmer.";
  });
}

/* ————————— Scores ————————— */

export async function reviewScoreAction(formData) {
  return runAction(formData, "/admin/scores", async () => {
    const user = await requireAdmin("scores:review");
    requirePermission(user, "scores:review");
    const scoreId = text(formData.get("score_id"), {
      min: 8,
      max: 80,
      label: "Le score",
    });
    const decision = choice(
      formData.get("decision"),
      ["approved", "rejected"],
      "La décision",
    );
    const note = optionalText(formData.get("review_note"), {
      max: 1000,
      label: "La note",
    });
    if (decision === "rejected" && !note) {
      throw new ActionError("Précisez le motif du refus du score.");
    }
    const db = getDb();
    const score = db
      .prepare(
        `SELECT s.*, m.home_team, m.away_team, m.competition
         FROM scores s
         JOIN designations d ON d.id = s.designation_id
         JOIN matches m ON m.id = d.match_id
         WHERE s.id = ?`,
      )
      .get(scoreId);
    if (!score) throw new ActionError("Ce score est introuvable.");
    const now = nowIso();
    db.prepare(
      `UPDATE scores SET status = ?, reviewed_by = ?, reviewed_at = ?, review_note = ?
       WHERE id = ?`,
    ).run(decision, user.id, now, note, scoreId);
    notifyUser({
      userId: score.referee_id,
      type: "score",
      title: decision === "approved" ? "Score validé" : "Score refusé",
      body:
        decision === "approved"
          ? `Le score de ${score.home_team} – ${score.away_team} (${score.competition}) a été validé et peut être publié.`
          : `Le score de ${score.home_team} – ${score.away_team} a été refusé. Motif : ${note}`,
      link: "/arbitre/historique",
      dedupeKey: `score-reviewed:${scoreId}:${decision}:${now}`,
    });
    logAudit({
      actorId: user.id,
      action: decision === "approved" ? "score.approve" : "score.reject",
      objectType: "score",
      objectId: scoreId,
      details: { note },
    });
    return decision === "approved"
      ? "Le score est validé. Il apparaît désormais dans les résultats publics."
      : "Le score est refusé. L’arbitre peut le soumettre à nouveau.";
  });
}

/* ————————— Candidatures ————————— */

export async function reviewApplicationAction(formData) {
  return runAction(formData, "/admin/candidatures", async () => {
    const user = await requireAdmin("applications:review");
    requirePermission(user, "applications:review");
    const applicationId = text(formData.get("application_id"), {
      min: 8,
      max: 80,
      label: "La candidature",
    });
    const decision = choice(
      formData.get("decision"),
      ["accepted", "rejected", "pending"],
      "La décision",
    );
    const note = optionalText(formData.get("review_note"), {
      max: 2000,
      label: "La note",
    });
    if (decision === "rejected" && !note) {
      throw new ActionError("Indiquez un motif pour informer le candidat.");
    }
    const db = getDb();
    const application = db
      .prepare(
        `SELECT a.*, u.first_name, u.last_name
         FROM applications a JOIN users u ON u.id = a.user_id
         WHERE a.id = ?`,
      )
      .get(applicationId);
    if (!application) throw new ActionError("Cette candidature est introuvable.");
    db.prepare(
      `UPDATE applications SET status = ?, review_note = ?, reviewed_by = ?, updated_at = ?
       WHERE id = ?`,
    ).run(decision, note, user.id, nowIso(), applicationId);
    const labels = {
      accepted: "Candidature acceptée",
      rejected: "Candidature refusée",
      pending: "Candidature remise en instruction",
    };
    notifyUser({
      userId: application.user_id,
      type: "application",
      title: labels[decision],
      body:
        decision === "accepted"
          ? "Votre candidature a été acceptée par la CRA. Consultez votre dossier pour prendre connaissance de la suite."
          : decision === "rejected"
            ? `Votre candidature a été refusée. Motif : ${note}`
            : "Votre candidature est de nouveau en cours d’instruction.",
      link: "/candidat/dossier",
      dedupeKey: `application-review:${applicationId}:${decision}:${Date.now()}`,
    });
    logAudit({
      actorId: user.id,
      action: `application.${decision}`,
      objectType: "application",
      objectId: applicationId,
      details: { note },
    });
    return `${labels[decision]}. Le candidat a été notifié dans son espace.`;
  });
}

/* ————————— Membres ————————— */

export async function updateMemberAction(formData) {
  return runAction(formData, "/admin/membres", async () => {
    const user = await requireAdmin("members:write");
    requirePermission(user, "members:write");
    const userId = text(formData.get("user_id"), {
      min: 8,
      max: 80,
      label: "Le compte",
    });
    const db = getDb();
    const target = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
    if (!target) throw new ActionError("Ce compte est introuvable.");
    if (target.role !== "referee") {
      throw new ActionError(
        "Seuls les comptes arbitres peuvent recevoir une fonction et un grade depuis cet écran.",
      );
    }
    const membershipStatus = choice(
      formData.get("membership_status"),
      ["pending", "active", "suspended"],
      "Le statut",
    );
    const functionValue = optionalText(formData.get("referee_function"), {
      max: 20,
      label: "La fonction",
    });
    if (functionValue && !["central", "assistant"].includes(functionValue)) {
      throw new ActionError("La fonction sélectionnée n’est pas valide.");
    }
    const gradeValue = optionalText(formData.get("grade"), {
      max: 20,
      label: "Le grade",
    });
    if (gradeValue && !["regional", "ligue", "federal"].includes(gradeValue)) {
      throw new ActionError("Le grade sélectionné n’est pas valide.");
    }
    const noteRaw = optionalText(formData.get("grade_note"), {
      max: 10,
      label: "La note",
    });
    let gradeNote = null;
    if (noteRaw) {
      const parsed = Number(noteRaw.replace(",", "."));
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 20) {
        throw new ActionError("La note doit être comprise entre 0 et 20.");
      }
      gradeNote = parsed;
    }
    if (membershipStatus === "active" && (!functionValue || !gradeValue)) {
      throw new ActionError(
        "Pour valider un compte arbitre, attribuez une fonction et un grade. La fonction et le grade relèvent de la CRA.",
      );
    }
    db.prepare(
      `UPDATE users SET membership_status = ?, referee_function = ?, grade = ?,
         grade_note = ?, updated_at = ? WHERE id = ?`,
    ).run(
      membershipStatus,
      functionValue || null,
      gradeValue || null,
      gradeNote,
      nowIso(),
      userId,
    );
    if (membershipStatus !== target.membership_status) {
      notifyUser({
        userId,
        type: "account",
        title:
          membershipStatus === "active"
            ? "Votre compte arbitre est validé"
            : membershipStatus === "suspended"
              ? "Votre compte arbitre est suspendu"
              : "Votre compte arbitre repasse en attente",
        body:
          membershipStatus === "active"
            ? "La CRA a validé votre compte. Vous pouvez désormais consulter vos désignations et déclarer vos disponibilités."
            : membershipStatus === "suspended"
              ? "La CRA a suspendu votre compte. Contactez l’administration pour plus d’informations."
              : "Votre compte est de nouveau en attente de validation.",
        link: membershipStatus === "active" ? "/arbitre" : "/compte-en-attente",
        dedupeKey: `membership:${userId}:${membershipStatus}:${Date.now()}`,
      });
    }
    logAudit({
      actorId: user.id,
      action: "member.update",
      objectType: "user",
      objectId: userId,
      details: { membershipStatus, refereeFunction: functionValue, grade: gradeValue, gradeNote },
    });
    return "La situation du compte arbitre a été mise à jour.";
  });
}

export async function setAdminRoleAction(formData) {
  return runAction(formData, "/admin/membres", async () => {
    const user = await requireAdmin();
    if (user.admin_role !== "super_admin") {
      throw new ActionError("Seul le super-administrateur peut gérer les rôles administratifs.");
    }
    const userId = text(formData.get("user_id"), {
      min: 8,
      max: 80,
      label: "Le compte",
    });
    const adminRole = choice(
      formData.get("admin_role"),
      ["super_admin", "designations", "communication", "members"],
      "Le rôle administratif",
    );
    const db = getDb();
    const target = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
    if (!target) throw new ActionError("Ce compte est introuvable.");
    db.prepare(
      `UPDATE users SET role = 'admin', admin_role = ?, membership_status = 'active',
         updated_at = ? WHERE id = ?`,
    ).run(adminRole, nowIso(), userId);
    notifyUser({
      userId,
      type: "account",
      title: "Accès administratif accordé",
      body: "Un super-administrateur vous a accordé un accès à l’administration de la plateforme.",
      link: "/admin",
      dedupeKey: `admin-role:${userId}:${adminRole}:${Date.now()}`,
    });
    logAudit({
      actorId: user.id,
      action: "admin.role_update",
      objectType: "user",
      objectId: userId,
      details: { adminRole },
    });
    return "Le rôle administratif a été mis à jour.";
  });
}

/* ————————— Publications ————————— */

export async function saveNewsAction(formData) {
  return runAction(formData, "/admin/publications?tab=actualites", async () => {
    const user = await requireAdmin("publications:write");
    requirePermission(user, "publications:write");
    const id = optionalText(formData.get("id"), { max: 80, label: "L’article" });
    const title = text(formData.get("title"), {
      min: 5,
      max: 200,
      label: "Le titre",
    });
    const excerpt = text(formData.get("excerpt"), {
      min: 10,
      max: 500,
      label: "Le résumé",
    });
    const body = text(formData.get("body"), {
      min: 20,
      max: 20000,
      label: "Le contenu",
    });
    const tag = optionalText(formData.get("tag"), { max: 60, label: "L’étiquette" });
    const status = statusChoice(formData.get("status"), ["draft", "published"]);
    const db = getDb();
    const now = nowIso();
    const imageId = await maybeUploadPublicImage(formData, user.id);
    if (id) {
      const existing = db.prepare("SELECT * FROM news WHERE id = ?").get(id);
      if (!existing) throw new ActionError("Cet article est introuvable.");
      const publishedAt =
        status === "published" ? existing.published_at || now : existing.published_at;
      db.prepare(
        `UPDATE news SET title = ?, excerpt = ?, body = ?, tag = ?, status = ?,
           published_at = ?, image_id = ?, updated_at = ? WHERE id = ?`,
      ).run(
        title,
        excerpt,
        body,
        tag,
        status,
        publishedAt,
        imageId || existing.image_id,
        now,
        id,
      );
      logAudit({
        actorId: user.id,
        action: "news.update",
        objectType: "news",
        objectId: id,
        details: { status },
      });
      return "L’actualité a été mise à jour.";
    }
    const slug = uniqueSlug(
      title
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 80),
    );
    const newsId = newId();
    db.prepare(
      `INSERT INTO news
       (id, title, slug, excerpt, body, tag, image_id, status, published_at,
        created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      newsId,
      title,
      slug,
      excerpt,
      body,
      tag,
      imageId,
      status,
      status === "published" ? now : null,
      user.id,
      now,
      now,
    );
    logAudit({
      actorId: user.id,
      action: "news.create",
      objectType: "news",
      objectId: newsId,
    });
    return status === "published"
      ? "L’actualité est publiée."
      : "L’actualité a été enregistrée en brouillon.";
  });
}

export async function saveEventAction(formData) {
  return runAction(formData, "/admin/publications?tab=evenements", async () => {
    const user = await requireAdmin("publications:write");
    requirePermission(user, "publications:write");
    const id = optionalText(formData.get("id"), { max: 80, label: "L’événement" });
    const title = text(formData.get("title"), {
      min: 3,
      max: 200,
      label: "Le titre",
    });
    const description = optionalText(formData.get("description"), {
      max: 4000,
      label: "La description",
    });
    const startsAt = localDateTime(formData.get("starts_at"), "La date et l’heure");
    const location = text(formData.get("location"), {
      min: 2,
      max: 200,
      label: "Le lieu",
    });
    const type = optionalText(formData.get("type"), { max: 60, label: "Le type" });
    const status = statusChoice(formData.get("status"), ["draft", "published"]);
    const db = getDb();
    const now = nowIso();
    if (id) {
      const existing = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
      if (!existing) throw new ActionError("Cet événement est introuvable.");
      db.prepare(
        `UPDATE events SET title = ?, description = ?, starts_at = ?, location = ?,
           type = ?, status = ?, updated_at = ? WHERE id = ?`,
      ).run(title, description, startsAt, location, type, status, now, id);
      logAudit({
        actorId: user.id,
        action: "event.update",
        objectType: "event",
        objectId: id,
        details: { status },
      });
      return "L’événement a été mis à jour.";
    }
    const eventId = newId();
    db.prepare(
      `INSERT INTO events
       (id, title, description, starts_at, location, type, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(eventId, title, description, startsAt, location, type, status, user.id, now, now);
    logAudit({
      actorId: user.id,
      action: "event.create",
      objectType: "event",
      objectId: eventId,
    });
    return status === "published"
      ? "L’événement est publié dans l’agenda."
      : "L’événement a été enregistré en brouillon.";
  });
}

export async function saveGalleryAction(formData) {
  return runAction(formData, "/admin/publications?tab=galerie", async () => {
    const user = await requireAdmin("publications:write");
    requirePermission(user, "publications:write");
    const id = optionalText(formData.get("id"), { max: 80, label: "La photo" });
    const title = text(formData.get("title"), {
      min: 2,
      max: 200,
      label: "Le titre",
    });
    const caption = optionalText(formData.get("caption"), {
      max: 500,
      label: "La légende",
    });
    const status = statusChoice(formData.get("status"), ["draft", "published"]);
    const db = getDb();
    const now = nowIso();
    const imageId = await maybeUploadPublicImage(formData, user.id);
    if (id) {
      const existing = db.prepare("SELECT * FROM gallery_items WHERE id = ?").get(id);
      if (!existing) throw new ActionError("Cette photo est introuvable.");
      db.prepare(
        `UPDATE gallery_items SET title = ?, caption = ?, document_id = ?, status = ?,
           updated_at = ? WHERE id = ?`,
      ).run(title, caption, imageId || existing.document_id, status, now, id);
      logAudit({
        actorId: user.id,
        action: "gallery.update",
        objectType: "gallery_item",
        objectId: id,
        details: { status },
      });
      return "La photo a été mise à jour.";
    }
    if (!imageId) {
      throw new ActionError("Choisissez une image JPEG ou PNG pour la galerie.");
    }
    const galleryId = newId();
    db.prepare(
      `INSERT INTO gallery_items
       (id, title, caption, document_id, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(galleryId, title, caption, imageId, status, user.id, now, now);
    logAudit({
      actorId: user.id,
      action: "gallery.create",
      objectType: "gallery_item",
      objectId: galleryId,
    });
    return status === "published" ? "La photo est publiée." : "La photo a été enregistrée en brouillon.";
  });
}

export async function savePartnerAction(formData) {
  return runAction(formData, "/admin/publications?tab=partenaires", async () => {
    const user = await requireAdmin("publications:write");
    requirePermission(user, "publications:write");
    const id = optionalText(formData.get("id"), { max: 80, label: "Le partenaire" });
    const name = text(formData.get("name"), {
      min: 2,
      max: 160,
      label: "Le nom",
    });
    const description = optionalText(formData.get("description"), {
      max: 2000,
      label: "La description",
    });
    const website = safeWebsite(formData.get("website"));
    const status = statusChoice(formData.get("status"), ["draft", "published"]);
    const db = getDb();
    const now = nowIso();
    const logoId = await maybeUploadPublicImage(formData, user.id);
    if (id) {
      const existing = db.prepare("SELECT * FROM partners WHERE id = ?").get(id);
      if (!existing) throw new ActionError("Ce partenaire est introuvable.");
      db.prepare(
        `UPDATE partners SET name = ?, description = ?, website = ?, logo_id = ?,
           status = ?, updated_at = ? WHERE id = ?`,
      ).run(name, description, website, logoId || existing.logo_id, status, now, id);
      logAudit({
        actorId: user.id,
        action: "partner.update",
        objectType: "partner",
        objectId: id,
        details: { status },
      });
      return "Le partenaire a été mis à jour.";
    }
    const partnerId = newId();
    db.prepare(
      `INSERT INTO partners
       (id, name, description, website, logo_id, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(partnerId, name, description, website, logoId, status, user.id, now, now);
    logAudit({
      actorId: user.id,
      action: "partner.create",
      objectType: "partner",
      objectId: partnerId,
    });
    return status === "published"
      ? "Le partenaire est publié."
      : "Le partenaire a été enregistré en brouillon.";
  });
}

export async function saveAnnouncementAction(formData) {
  return runAction(formData, "/admin/publications?tab=annonces", async () => {
    const user = await requireAdmin("publications:write");
    requirePermission(user, "publications:write");
    const id = optionalText(formData.get("id"), { max: 80, label: "L’annonce" });
    const title = text(formData.get("title"), {
      min: 3,
      max: 200,
      label: "Le titre",
    });
    const body = text(formData.get("body"), {
      min: 10,
      max: 5000,
      label: "Le contenu",
    });
    const audience = choice(
      formData.get("audience"),
      ["all", "referees", "candidates"],
      "Le public",
    );
    const status = statusChoice(formData.get("status"), ["draft", "published"]);
    const db = getDb();
    const now = nowIso();
    if (id) {
      const existing = db.prepare("SELECT * FROM announcements WHERE id = ?").get(id);
      if (!existing) throw new ActionError("Cette annonce est introuvable.");
      const publishedAt =
        status === "published" ? existing.published_at || now : existing.published_at;
      db.prepare(
        `UPDATE announcements SET title = ?, body = ?, audience = ?, status = ?,
           published_at = ?, updated_at = ? WHERE id = ?`,
      ).run(title, body, audience, status, publishedAt, now, id);
      logAudit({
        actorId: user.id,
        action: "announcement.update",
        objectType: "announcement",
        objectId: id,
        details: { status },
      });
      return "L’annonce a été mise à jour.";
    }
    const announcementId = newId();
    db.prepare(
      `INSERT INTO announcements
       (id, title, body, audience, status, published_at, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      announcementId,
      title,
      body,
      audience,
      status,
      status === "published" ? now : null,
      user.id,
      now,
      now,
    );
    logAudit({
      actorId: user.id,
      action: "announcement.create",
      objectType: "announcement",
      objectId: announcementId,
    });
    return status === "published" ? "L’annonce est publiée." : "L’annonce a été enregistrée en brouillon.";
  });
}

const CONTENT_TABLES = {
  news: { table: "news", tab: "actualites", publishedColumn: true },
  event: { table: "events", tab: "evenements", publishedColumn: false },
  gallery: { table: "gallery_items", tab: "galerie", publishedColumn: false },
  partner: { table: "partners", tab: "partenaires", publishedColumn: false },
  announcement: { table: "announcements", tab: "annonces", publishedColumn: true },
};

export async function setContentStatusAction(formData) {
  return runAction(formData, "/admin/publications", async () => {
    const user = await requireAdmin("publications:write");
    requirePermission(user, "publications:write");
    const type = choice(
      formData.get("type"),
      Object.keys(CONTENT_TABLES),
      "Le type de contenu",
    );
    const id = text(formData.get("id"), { min: 8, max: 80, label: "Le contenu" });
    const status = choice(formData.get("status"), ["draft", "published"], "Le statut");
    const config = CONTENT_TABLES[type];
    const db = getDb();
    if (config.publishedColumn) {
      db.prepare(
        `UPDATE ${config.table} SET status = ?, published_at = CASE
           WHEN ? = 'published' THEN COALESCE(published_at, ?)
           ELSE published_at END, updated_at = ? WHERE id = ?`,
      ).run(status, status, nowIso(), nowIso(), id);
    } else {
      db.prepare(
        `UPDATE ${config.table} SET status = ?, updated_at = ? WHERE id = ?`,
      ).run(status, nowIso(), id);
    }
    logAudit({
      actorId: user.id,
      action: `${type}.status`,
      objectType: type,
      objectId: id,
      details: { status },
    });
    return status === "published" ? "Le contenu est publié." : "Le contenu repasse en brouillon.";
  });
}

export async function deleteContentAction(formData) {
  return runAction(formData, "/admin/publications", async () => {
    const user = await requireAdmin("publications:write");
    requirePermission(user, "publications:write");
    const type = choice(
      formData.get("type"),
      Object.keys(CONTENT_TABLES),
      "Le type de contenu",
    );
    const id = text(formData.get("id"), { min: 8, max: 80, label: "Le contenu" });
    const config = CONTENT_TABLES[type];
    getDb().prepare(`DELETE FROM ${config.table} WHERE id = ?`).run(id);
    logAudit({
      actorId: user.id,
      action: `${type}.delete`,
      objectType: type,
      objectId: id,
    });
    return "Le contenu a été supprimé.";
  });
}

/* ————————— Contact ————————— */

export async function updateContactStatusAction(formData) {
  return runAction(formData, "/admin/contact", async () => {
    const user = await requireAdmin("contact:write");
    requirePermission(user, "contact:write");
    const id = text(formData.get("contact_id"), {
      min: 8,
      max: 80,
      label: "Le message",
    });
    const status = choice(
      formData.get("status"),
      ["new", "read", "archived"],
      "Le statut",
    );
    getDb()
      .prepare("UPDATE contact_messages SET status = ? WHERE id = ?")
      .run(status, id);
    logAudit({
      actorId: user.id,
      action: "contact.status",
      objectType: "contact_message",
      objectId: id,
      details: { status },
    });
    return "Le message de contact a été mis à jour.";
  });
}

/* ————————— Notifications administratives ————————— */

export async function broadcastAnnouncementAction(formData) {
  return runAction(formData, "/admin/publications?tab=annonces", async () => {
    const user = await requireAdmin("publications:write");
    requirePermission(user, "publications:write");
    const announcementId = text(formData.get("announcement_id"), {
      min: 8,
      max: 80,
      label: "L’annonce",
    });
    const announcement = getDb()
      .prepare("SELECT * FROM announcements WHERE id = ?")
      .get(announcementId);
    if (!announcement) throw new ActionError("Cette annonce est introuvable.");
    const clauses = ["role <> 'admin'", "membership_status = 'active'"];
    const params = [];
    if (announcement.audience === "referees") {
      clauses.push("role = 'referee'");
    } else if (announcement.audience === "candidates") {
      clauses.push("role = 'candidate'");
    } else {
      clauses.push("role IN ('referee', 'candidate')");
    }
    const users = getDb()
      .prepare(`SELECT id FROM users WHERE ${clauses.join(" AND ")}`)
      .all(...params);
    let sent = 0;
    for (const person of users) {
      if (
        notifyUser({
          userId: person.id,
          type: "system",
          title: "Nouvelle annonce de la CRA",
          body: announcement.title,
          link: "/annonces",
          dedupeKey: `announcement:${announcement.id}:${person.id}`,
        })
      ) {
        sent += 1;
      }
    }
    logAudit({
      actorId: user.id,
      action: "announcement.notify",
      objectType: "announcement",
      objectId: announcementId,
      details: { sent },
    });
    notifyAdmins({
      adminRoles: ["super_admin"],
      type: "system",
      title: "Annonce diffusée",
      body: `${user.first_name} ${user.last_name} a diffusé « ${announcement.title} » à ${sent} destinataire(s).`,
      link: "/admin/journal",
    });
    return `L’annonce a été diffusée à ${sent} destinataire${sent > 1 ? "s" : ""}.`;
  });
}
