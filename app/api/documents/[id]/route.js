import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getDocument, readDocumentFile } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function notFound() {
  return new Response("Document introuvable.", { status: 404 });
}

function forbidden() {
  return new Response("Accès à ce document non autorisé.", { status: 403 });
}

function allowedForAdmin(user, purpose) {
  if (!user) return false;
  if (can(user, "*")) return true;
  if (purpose === "application") return can(user, "applications:read");
  if (purpose === "message") return can(user, "messages:read");
  return false;
}

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!UUID.test(id)) return notFound();

  const document = await getDocument(id);
  if (!document) return notFound();

  if (document.visibility !== "public") {
    const user = await getCurrentUser();
    if (!user) return forbidden();
    const isOwner = document.owner_id === user.id;
    if (!isOwner && !allowedForAdmin(user, document.purpose)) return forbidden();
  }

  let buffer;
  try {
    buffer = await readDocumentFile(document);
  } catch {
    return notFound();
  }

  const headers = new Headers({
    "Content-Type": document.mime,
    "Content-Length": String(buffer.length),
    "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(document.original_name)}`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control":
      document.visibility === "public"
        ? "public, max-age=3600"
        : "private, no-store, max-age=0",
  });

  return new Response(buffer, { status: 200, headers });
}
