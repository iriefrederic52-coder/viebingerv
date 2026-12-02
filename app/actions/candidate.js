"use server";

import { getDb, newId, nowIso } from "@/lib/db";
import { requireCandidate } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { notifyAdmins } from "@/lib/notifications";
import { saveUpload } from "@/lib/uploads";
import { runAction } from "@/lib/action-helpers";
import { ActionError, optionalText, text } from "@/lib/validation";

export async function saveApplicationAction(formData) {
  return runAction(formData, "/candidat/dossier", async () => {
    const user = await requireCandidate();
    const motivation = text(formData.get("motivation"), {
      min: 50,
      max: 4000,
      label: "La motivation",
    });
    const experience = optionalText(formData.get("experience"), {
      max: 2500,
      label: "L’expérience",
    });

    const db = getDb();
    const existing = await db
      .prepare("SELECT * FROM applications WHERE user_id = ?")
      .get(user.id);
    if (existing?.status === "accepted") {
      throw new ActionError("Votre candidature est déjà acceptée et ne peut plus être modifiée.");
    }

    let documentId = existing?.document_id || null;
    const file = formData.get("document");
    if (file && typeof file !== "string" && file.size > 0) {
      const upload = await saveUpload({
        file,
        ownerId: user.id,
        purpose: "application",
        visibility: "private",
      });
      documentId = upload.id;
    }

    const now = nowIso();
    if (existing) {
      await db.prepare(
        `UPDATE applications
         SET motivation = ?, experience = ?, document_id = ?, status = 'pending',
             review_note = NULL, reviewed_by = NULL, updated_at = ?
         WHERE user_id = ?`,
      ).run(motivation, experience, documentId, now, user.id);
    } else {
      await db.prepare(
        `INSERT INTO applications
         (id, user_id, motivation, experience, document_id, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
      ).run(newId(), user.id, motivation, experience, documentId, now, now);
    }

    await logAudit({
      actorId: user.id,
      action: existing ? "application.update" : "application.create",
      objectType: "application",
      objectId: existing?.id || null,
      details: { hasDocument: Boolean(documentId) },
    });
    await notifyAdmins({
      adminRoles: ["members", "super_admin"],
      type: "application",
      title: existing ? "Candidature mise à jour" : "Nouvelle candidature",
      body: `${user.first_name} ${user.last_name} a ${existing ? "mis à jour" : "déposé"} sa candidature.`,
      link: "/admin/candidatures",
    });
    return "Votre candidature a bien été enregistrée. Son statut est « en attente ».";
  });
}
