"use server";

import { getDb, newId, nowIso } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { notifyAdmins } from "@/lib/notifications";
import { runAction } from "@/lib/action-helpers";
import {
  email as validateEmail,
  optionalText,
  phone as validatePhone,
  text,
} from "@/lib/validation";

export async function contactAction(formData) {
  return runAction(formData, "/contact", async () => {
    const name = text(formData.get("name"), { min: 2, max: 120, label: "Le nom" });
    const email = validateEmail(formData.get("email"));
    const phone = validatePhone(formData.get("phone"));
    const subject = text(formData.get("subject"), {
      min: 3,
      max: 150,
      label: "L’objet",
    });
    const message = text(formData.get("message"), {
      min: 20,
      max: 4000,
      label: "Le message",
    });
    const id = newId();
    await getDb()
      .prepare(
        `INSERT INTO contact_messages
         (id, name, email, phone, subject, message, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'new', ?)`,
      )
      .run(id, name, email, phone, subject, message, nowIso());

    await logAudit({
      actorId: null,
      action: "contact.received",
      objectType: "contact_message",
      objectId: id,
      details: { subject },
    });
    await notifyAdmins({
      adminRoles: ["communication", "super_admin"],
      type: "message",
      title: "Nouveau message de contact",
      body: `${name} a envoyé un message : « ${subject} ».`,
      link: "/admin/contact",
    });

    return "Votre message a bien été enregistré. Il sera examiné par la CRA.";
  });
}
