"use server";

import { getDb, nowIso } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/notifications";
import { runAction } from "@/lib/action-helpers";
import { text } from "@/lib/validation";

export async function markNotificationAction(formData) {
  return runAction(formData, "/notifications", async () => {
    const user = await requireUser();
    const id = text(formData.get("notification_id"), {
      min: 8,
      max: 80,
      label: "La notification",
    });
    await markNotificationRead(user.id, id);
    return "Notification marquée comme lue.";
  });
}

export async function markAllNotificationsAction(formData) {
  return runAction(formData, "/notifications", async () => {
    const user = await requireUser();
    await markAllNotificationsRead(user.id);
    await getDb()
      .prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL")
      .run(nowIso(), user.id);
    return "Toutes vos notifications ont été marquées comme lues.";
  });
}
