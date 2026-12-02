import { timingSafeEqual } from "node:crypto";
import { createReminders } from "@/lib/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function providedSecret(request) {
  const header = request.headers.get("authorization") || "";
  if (header.startsWith("Bearer ")) return header.slice(7).trim();
  return request.headers.get("x-cron-secret") || "";
}

async function run(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json(
      {
        ok: false,
        error:
          "CRON_SECRET n’est pas configuré. Définissez-le avant d’exposer cette tâche.",
      },
      { status: 503 },
    );
  }
  if (!safeEqual(providedSecret(request), secret)) {
    return Response.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }

  try {
    const result = await createReminders();
    return Response.json({
      ok: true,
      inspected: result.inspected,
      created: result.created,
      channel: "in_app",
      external_status: "not_configured",
      note: "Rappels internes uniquement : aucun e-mail ni SMS externe n’est envoyé.",
    });
  } catch (error) {
    console.error("Reminder task error", error);
    return Response.json(
      { ok: false, error: "La tâche de rappel a échoué." },
      { status: 500 },
    );
  }
}

export async function GET(request) {
  return run(request);
}

export async function POST(request) {
  return run(request);
}
