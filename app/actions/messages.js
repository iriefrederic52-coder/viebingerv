"use server";

import { getDb, newId, nowIso } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { notifyAdmins, notifyUser } from "@/lib/notifications";
import { runAction } from "@/lib/action-helpers";
import { canAccessConversation } from "@/lib/permissions";
import { ActionError, text } from "@/lib/validation";
import { redirect } from "next/navigation";

const CATEGORY_ROLES = {
  candidate: ["members", "super_admin"],
  referee: ["members", "designations", "super_admin"],
  general: ["communication", "super_admin"],
};

function categoryForUser(user) {
  if (user.role === "candidate") return "candidate";
  if (user.role === "referee") return "referee";
  return "general";
}

export async function startConversationAction(formData) {
  return runAction(formData, "/messages", async () => {
    const user = await requireUser();
    if (user.role === "admin") {
      throw new ActionError("Utilisez une conversation existante pour répondre.");
    }
    const subject = text(formData.get("subject"), {
      min: 3,
      max: 140,
      label: "L’objet",
    });
    const body = text(formData.get("body"), {
      min: 10,
      max: 4000,
      label: "Le message",
    });
    const db = getDb();
    const conversationId = newId();
    const now = nowIso();
    const category = categoryForUser(user);
    await db.prepare(
      `INSERT INTO conversations (id, user_id, category, subject, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'open', ?, ?)`,
    ).run(conversationId, user.id, category, subject, now, now);
    await db.prepare(
      `INSERT INTO messages
       (id, conversation_id, sender_id, body, created_at, read_by_user_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(newId(), conversationId, user.id, body, now, now);
    await notifyAdmins({
      adminRoles: CATEGORY_ROLES[category],
      type: "message",
      title: "Nouvelle conversation",
      body: `${user.first_name} ${user.last_name} a ouvert une conversation : « ${subject} ».`,
      link: `/admin/messages/${conversationId}`,
    });
    await logAudit({
      actorId: user.id,
      action: "conversation.create",
      objectType: "conversation",
      objectId: conversationId,
    });
    redirect(`/messages/${conversationId}?ok=${encodeURIComponent("Votre message a été transmis à la CRA.")}`);
  });
}

export async function replyMessageAction(formData) {
  return runAction(formData, "/messages", async () => {
    const user = await requireUser();
    const conversationId = text(formData.get("conversation_id"), {
      min: 8,
      max: 80,
      label: "La conversation",
    });
    const body = text(formData.get("body"), {
      min: 1,
      max: 4000,
      label: "Le message",
    });
    const db = getDb();
    const conversation = await db
      .prepare("SELECT * FROM conversations WHERE id = ?")
      .get(conversationId);
    if (!conversation) throw new ActionError("Cette conversation n’existe pas.");
    if (conversation.status === "closed") {
      throw new ActionError("Cette conversation est close.");
    }

    const isOwner = conversation.user_id === user.id;
    const isAdminReader = user.role === "admin" && canAccessConversation(user, conversation.category);
    if (!isOwner && !isAdminReader) {
      throw new ActionError("Vous n’avez pas accès à cette conversation.");
    }

    const now = nowIso();
    await db.prepare(
      `INSERT INTO messages (id, conversation_id, sender_id, body, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(newId(), conversationId, user.id, body, now);
    await db.prepare("UPDATE conversations SET updated_at = ? WHERE id = ?").run(now, conversationId);

    if (isOwner) {
      await db.prepare(
        "UPDATE messages SET read_by_user_at = ? WHERE conversation_id = ? AND read_by_user_at IS NULL AND sender_id = ?",
      ).run(now, conversationId, user.id);
      await notifyAdmins({
        adminRoles: CATEGORY_ROLES[conversation.category],
        type: "message",
        title: "Nouveau message",
        body: `${user.first_name} ${user.last_name} a répondu dans « ${conversation.subject} ».`,
        link: `/admin/messages/${conversationId}`,
      });
    } else {
      await db.prepare(
        "UPDATE messages SET read_by_admin_at = ? WHERE conversation_id = ? AND read_by_admin_at IS NULL AND sender_id = ?",
      ).run(now, conversationId, user.id);
      await notifyUser({
        userId: conversation.user_id,
        type: "message",
        title: "Réponse de la CRA",
        body: `Un administrateur a répondu à votre conversation « ${conversation.subject} ».`,
        link: `/messages/${conversationId}`,
      });
      await logAudit({
        actorId: user.id,
        action: "conversation.reply",
        objectType: "conversation",
        objectId: conversationId,
      });
    }
    return "Votre message a été envoyé.";
  });
}

export async function closeConversationAction(formData) {
  return runAction(formData, "/admin/messages", async () => {
    const user = await requireUser();
    if (user.role !== "admin") throw new ActionError("Action réservée à l’administration.");
    const conversationId = text(formData.get("conversation_id"), {
      min: 8,
      max: 80,
      label: "La conversation",
    });
    const db = getDb();
    const conversation = await db
      .prepare("SELECT * FROM conversations WHERE id = ?")
      .get(conversationId);
    if (!conversation || !canAccessConversation(user, conversation.category)) {
      throw new ActionError("Vous n’avez pas accès à cette conversation.");
    }
    await db.prepare("UPDATE conversations SET status = 'closed', updated_at = ? WHERE id = ?").run(
      nowIso(),
      conversationId,
    );
    await notifyUser({
      userId: conversation.user_id,
      type: "message",
      title: "Conversation close",
      body: `La conversation « ${conversation.subject} » a été close par la CRA.`,
      link: `/messages/${conversationId}`,
    });
    await logAudit({
      actorId: user.id,
      action: "conversation.close",
      objectType: "conversation",
      objectId: conversationId,
    });
    return "La conversation a été close.";
  });
}
