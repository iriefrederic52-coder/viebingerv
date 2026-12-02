import Link from "next/link";
import { redirect } from "next/navigation";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { startConversationAction } from "@/app/actions/messages";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }) {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin/messages");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const db = getDb();
  const conversations = await db
    .prepare(
      `SELECT c.*,
        (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_body,
        (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id <> ? AND m.read_by_user_at IS NULL) AS unread
       FROM conversations c
       WHERE c.user_id = ?
       ORDER BY c.updated_at DESC`,
    )
    .all(user.id, user.id);

  return (
    <>
      <DashboardTitle
        eyebrow="Messagerie"
        title="Mes échanges avec la CRA"
        lead="Les messages sont visibles par vous et par les administrateurs concernés par votre profil."
      />
      <Notice success={success} error={error} />

      <div className="message-layout">
        <section className="panel">
          <h2>Conversations</h2>
          {conversations.length ? (
            <div className="conversation-list">
              {conversations.map((conversation) => (
                <Link
                  className={`conversation-row ${conversation.unread ? "is-unread" : ""}`}
                  href={`/messages/${conversation.id}`}
                  key={conversation.id}
                >
                  <div>
                    <strong>{conversation.subject}</strong>
                    <p>{conversation.last_body || "Aucun message"}</p>
                  </div>
                  <div className="conversation-meta">
                    <time dateTime={conversation.updated_at}>
                      {formatDateTime(conversation.updated_at)}
                    </time>
                    {conversation.unread ? <span className="count-dot">{conversation.unread}</span> : null}
                    <span className={`badge badge-${conversation.status}`}>{conversation.status === "open" ? "Ouverte" : "Close"}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="muted">Vous n’avez pas encore de conversation.</p>
          )}
        </section>

        <section className="panel">
          <h2>Nouvelle conversation</h2>
          <p className="form-intro">
            Pour une question liée à votre dossier, une désignation ou une
            démarche administrative.
          </p>
          <form action={startConversationAction} className="form-stack">
            <input type="hidden" name="_csrf" value={user.csrf_token} />
            <input type="hidden" name="_return" value="/messages" />
            <div className="field">
              <label htmlFor="message-subject">Objet *</label>
              <input id="message-subject" name="subject" required minLength={3} maxLength={140} />
            </div>
            <div className="field">
              <label htmlFor="message-body">Message *</label>
              <textarea id="message-body" name="body" required minLength={10} maxLength={4000} rows={6} />
            </div>
            <SubmitButton pendingLabel="Envoi…">Envoyer à la CRA</SubmitButton>
          </form>
        </section>
      </div>
    </>
  );
}
