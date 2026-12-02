import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import { requireUser } from "@/lib/auth";
import { getDb, nowIso } from "@/lib/db";
import { replyMessageAction } from "@/app/actions/messages";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Conversation" };

export default async function ConversationPage({ params, searchParams }) {
  const user = await requireUser();
  if (user.role === "admin") {
    const { id } = await params;
    redirect(`/admin/messages/${id}`);
  }
  const { id } = await params;
  const query = await searchParams;
  const { success, error } = noticeFromSearchParams(query);
  const db = getDb();
  const conversation = await db
    .prepare("SELECT * FROM conversations WHERE id = ? AND user_id = ?")
    .get(id, user.id);
  if (!conversation) notFound();

  await db.prepare(
    "UPDATE messages SET read_by_user_at = ? WHERE conversation_id = ? AND sender_id <> ? AND read_by_user_at IS NULL",
  ).run(nowIso(), id, user.id);
  const messages = await db
    .prepare(
      `SELECT m.*, u.first_name, u.last_name, u.role
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = ? ORDER BY m.created_at ASC`,
    )
    .all(id);

  return (
    <>
      <DashboardTitle
        eyebrow="Messagerie"
        title={conversation.subject}
        lead={`Conversation ${conversation.status === "open" ? "ouverte" : "close"} — ${formatDateTime(conversation.created_at)}`}
        actions={<Link className="button button-outline button-small" href="/messages">← Toutes les conversations</Link>}
      />
      <Notice success={success} error={error} />
      <div className="thread-panel">
        <div className="thread-messages">
          {messages.map((message) => {
            const mine = message.sender_id === user.id;
            return (
              <article className={`message-bubble ${mine ? "message-mine" : "message-theirs"}`} key={message.id}>
                <div className="message-meta">
                  <strong>{mine ? "Vous" : message.role === "admin" ? "Administration CRA" : `${message.first_name} ${message.last_name}`}</strong>
                  <time dateTime={message.created_at}>{formatDateTime(message.created_at)}</time>
                </div>
                <p className="pre-line">{message.body}</p>
              </article>
            );
          })}
        </div>
        {conversation.status === "open" ? (
          <form action={replyMessageAction} className="thread-reply">
            <input type="hidden" name="_csrf" value={user.csrf_token} />
            <input type="hidden" name="_return" value={`/messages/${conversation.id}`} />
            <input type="hidden" name="conversation_id" value={conversation.id} />
            <div className="field">
              <label htmlFor="reply-body">Votre réponse *</label>
              <textarea id="reply-body" name="body" required maxLength={4000} rows={4} />
            </div>
            <SubmitButton pendingLabel="Envoi…">Répondre</SubmitButton>
          </form>
        ) : (
          <p className="muted">Cette conversation a été close par l’administration.</p>
        )}
      </div>
    </>
  );
}
