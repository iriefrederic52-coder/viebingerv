import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { ActionError, safePath } from "@/lib/validation";

function withNotice(path, key, message) {
  const url = new URL(path, "http://local");
  url.searchParams.delete("ok");
  url.searchParams.delete("error");
  url.searchParams.set(key, message);
  return `${url.pathname}${url.search}${url.hash}`;
}

function isRedirect(error) {
  return typeof error?.digest === "string" && error.digest.startsWith("NEXT_REDIRECT");
}

export async function runAction(formData, fallback, handler) {
  const returnPath = safePath(formData.get("_return"), fallback);
  try {
    const session = await getCurrentSession();
    if (session) {
      const supplied = formData.get("_csrf");
      if (typeof supplied !== "string" || supplied !== session.user.csrf_token) {
        throw new ActionError(
          "Votre session de sécurité a expiré. Rechargez la page puis réessayez.",
        );
      }
    }
    const message = await handler(session);
    redirect(withNotice(returnPath, "ok", message || "Opération enregistrée."));
  } catch (error) {
    if (isRedirect(error)) throw error;
    if (error instanceof ActionError) {
      redirect(withNotice(returnPath, "error", error.message));
    }
    console.error("Action error", error);
    redirect(
      withNotice(
        returnPath,
        "error",
        "Une erreur inattendue est survenue. Aucune modification n’a été enregistrée.",
      ),
    );
  }
}

export function noticeFromSearchParams(searchParams) {
  return {
    success: typeof searchParams?.ok === "string" ? searchParams.ok : null,
    error: typeof searchParams?.error === "string" ? searchParams.error : null,
  };
}
