"use server";

import { getDb, newId, nowIso } from "@/lib/db";
import { requireReferee } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { notifyAdmins } from "@/lib/notifications";
import { runAction } from "@/lib/action-helpers";
import { canSetAvailability } from "@/lib/dates";
import {
  ActionError,
  choice,
  day as validateDay,
  integerInRange,
  optionalText,
  phone as validatePhone,
  text,
} from "@/lib/validation";

async function designationWithMatch(id, refereeId) {
  return getDb()
    .prepare(
      `SELECT d.*, m.competition, m.home_team, m.away_team, m.venue,
              m.kickoff_at, m.status AS match_status
       FROM designations d
       JOIN matches m ON m.id = d.match_id
       WHERE d.id = ? AND d.referee_id = ?`,
    )
    .get(id, refereeId);
}

export async function respondDesignationAction(formData) {
  return runAction(formData, "/arbitre/designations", async () => {
    const user = await requireReferee();
    const designationId = text(formData.get("designation_id"), {
      min: 8,
      max: 80,
      label: "La désignation",
    });
    const response = choice(
      formData.get("response"),
      ["confirm", "unavailable", "urgent"],
      "La réponse",
    );
    const designation = await designationWithMatch(designationId, user.id);
    if (!designation) throw new ActionError("Cette désignation est introuvable.");
    if (designation.match_status !== "published") {
      throw new ActionError("Cette désignation n’est pas encore publiée.");
    }
    if (!["pending", "confirmed"].includes(designation.status)) {
      throw new ActionError("Cette désignation a déjà reçu une réponse définitive.");
    }
    const hours = (new Date(designation.kickoff_at).getTime() - Date.now()) / 36e5;
    if (hours <= 0) {
      throw new ActionError("La rencontre a déjà commencé : la réponse n’est plus possible.");
    }

    const now = nowIso();
    const db = getDb();

    if (response === "confirm") {
      await db.prepare(
        `UPDATE designations
         SET status = 'confirmed', responded_at = ?, updated_at = ?
         WHERE id = ? AND referee_id = ?`,
      ).run(now, now, designationId, user.id);
      await logAudit({
        actorId: user.id,
        action: "designation.confirm",
        objectType: "designation",
        objectId: designationId,
      });
      return "Votre participation est confirmée.";
    }

    const reason = text(formData.get("reason"), {
      min: 10,
      max: 1000,
      label: "Le motif",
    });

    if (response === "unavailable" && hours < 48) {
      throw new ActionError(
        "La limite de 48 heures avant le match est dépassée. Vous pouvez uniquement signaler une urgence.",
      );
    }
    if (response === "urgent" && hours >= 48) {
      throw new ActionError(
        "Une urgence ne peut être signalée que dans les 48 heures précédant le match. Utilisez l’indisponibilité ordinaire.",
      );
    }

    const type = response === "urgent" ? "urgent" : "ordinary";
    await db.prepare(
      `UPDATE designations
       SET status = 'unavailable', responded_at = ?, unavailable_reason = ?,
           unavailable_type = ?, updated_at = ?
       WHERE id = ? AND referee_id = ?`,
    ).run(now, reason, type, now, designationId, user.id);

    await logAudit({
      actorId: user.id,
      action: type === "urgent" ? "designation.urgent_unavailable" : "designation.unavailable",
      objectType: "designation",
      objectId: designationId,
      details: { reason },
    });
    await notifyAdmins({
      adminRoles: ["designations", "super_admin"],
      type: "designation",
      title: type === "urgent" ? "Urgence signalée" : "Indisponibilité signalée",
      body: `${user.first_name} ${user.last_name} est indisponible pour ${designation.home_team} – ${designation.away_team} (${designation.competition}). Motif : ${reason}`,
      link: `/admin/designations/${designation.match_id}`,
    });
    return type === "urgent"
      ? "Votre urgence a été signalée au responsable des désignations."
      : "Votre indisponibilité a été signalée. Le responsable des désignations est notifié.";
  });
}

export async function saveAvailabilityAction(formData) {
  return runAction(formData, "/arbitre/disponibilites", async () => {
    const user = await requireReferee();
    const day = validateDay(formData.get("day"));
    if (!canSetAvailability(day)) {
      throw new ActionError(
        "Les disponibilités sont closes à J-7. Cette date ne peut plus être modifiée.",
      );
    }
    const status = choice(
      formData.get("status"),
      ["available", "unavailable"],
      "La disponibilité",
    );
    const note = optionalText(formData.get("note"), {
      max: 500,
      label: "La précision",
    });
    const db = getDb();
    const now = nowIso();
    await db.prepare(
      `INSERT INTO referee_availability
       (id, referee_id, day, status, note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(referee_id, day) DO UPDATE SET
         status = excluded.status, note = excluded.note, updated_at = excluded.updated_at`,
    ).run(newId(), user.id, day, status, note, now, now);
    await logAudit({
      actorId: user.id,
      action: "availability.save",
      objectType: "referee_availability",
      objectId: `${user.id}:${day}`,
      details: { status },
    });
    return status === "available"
      ? "Votre disponibilité a été enregistrée. Elle reste indicative."
      : "Votre indisponibilité a été enregistrée pour cette date.";
  });
}

export async function deleteAvailabilityAction(formData) {
  return runAction(formData, "/arbitre/disponibilites", async () => {
    const user = await requireReferee();
    const id = text(formData.get("availability_id"), {
      min: 8,
      max: 80,
      label: "La disponibilité",
    });
    const row = await getDb()
      .prepare("SELECT * FROM referee_availability WHERE id = ? AND referee_id = ?")
      .get(id, user.id);
    if (!row) throw new ActionError("Cette disponibilité est introuvable.");
    if (!canSetAvailability(row.day)) {
      throw new ActionError(
        "Cette date est close depuis J-7 et ne peut plus être supprimée.",
      );
    }
    await getDb()
      .prepare("DELETE FROM referee_availability WHERE id = ? AND referee_id = ?")
      .run(id, user.id);
    await logAudit({
      actorId: user.id,
      action: "availability.delete",
      objectType: "referee_availability",
      objectId: id,
    });
    return "La disponibilité a été supprimée.";
  });
}

export async function submitScoreAction(formData) {
  return runAction(formData, "/arbitre/designations", async () => {
    const user = await requireReferee();
    const designationId = text(formData.get("designation_id"), {
      min: 8,
      max: 80,
      label: "La désignation",
    });
    const designation = await designationWithMatch(designationId, user.id);
    if (!designation) throw new ActionError("Cette désignation est introuvable.");
    if (designation.referee_role !== "central") {
      throw new ActionError(
        "La saisie du score est réservée à l’arbitre central désigné.",
      );
    }
    if (designation.status !== "confirmed") {
      throw new ActionError(
        "Vous devez avoir confirmé votre participation avant de saisir un score.",
      );
    }
    if (new Date(designation.kickoff_at).getTime() > Date.now()) {
      throw new ActionError("Le score ne peut être saisi qu’après la rencontre.");
    }
    const homeScore = integerInRange(formData.get("home_score"), 0, 99, "Le score de l’équipe recevante");
    const awayScore = integerInRange(formData.get("away_score"), 0, 99, "Le score de l’équipe visiteuse");
    const notes = optionalText(formData.get("notes"), {
      max: 2000,
      label: "Les observations",
    });
    const db = getDb();
    const existing = await db
      .prepare("SELECT * FROM scores WHERE designation_id = ?")
      .get(designationId);
    if (existing?.status === "approved") {
      throw new ActionError("Ce score a déjà été approuvé et ne peut plus être modifié.");
    }
    const now = nowIso();
    if (existing) {
      await db.prepare(
        `UPDATE scores
         SET home_score = ?, away_score = ?, notes = ?, status = 'pending',
             submitted_at = ?, reviewed_by = NULL, reviewed_at = NULL, review_note = NULL
         WHERE designation_id = ?`,
      ).run(homeScore, awayScore, notes, now, designationId);
    } else {
      await db.prepare(
        `INSERT INTO scores
         (id, designation_id, referee_id, home_score, away_score, notes, status, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
      ).run(newId(), designationId, user.id, homeScore, awayScore, notes, now);
    }
    await logAudit({
      actorId: user.id,
      action: "score.submit",
      objectType: "designation",
      objectId: designationId,
      details: { homeScore, awayScore },
    });
    await notifyAdmins({
      adminRoles: ["designations", "super_admin"],
      type: "score",
      title: "Score à valider",
      body: `Score soumis pour ${designation.home_team} – ${designation.away_team} : ${homeScore}–${awayScore}.`,
      link: "/admin/scores",
    });
    return "Votre score a été transmis. Il sera publié après validation par la CRA.";
  });
}

export async function updateRefereeProfileAction(formData) {
  return runAction(formData, "/arbitre/profil", async () => {
    const user = await requireReferee();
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
    const phone = validatePhone(formData.get("phone"));
    await getDb()
      .prepare(
        "UPDATE users SET first_name = ?, last_name = ?, phone = ?, updated_at = ? WHERE id = ?",
      )
      .run(firstName, lastName, phone, nowIso(), user.id);
    await logAudit({
      actorId: user.id,
      action: "profile.update",
      objectType: "user",
      objectId: user.id,
    });
    return "Votre profil a été mis à jour.";
  });
}
