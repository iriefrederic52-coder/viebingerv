import Link from "next/link";
import { notFound } from "next/navigation";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import { requireAdmin } from "@/lib/auth";
import { getDb, nowIso } from "@/lib/db";
import { canAccessConversation } from "@/lib/permissions";
import { getAdminConversation } from "@/lib/admin-data";
import { closeConversationAction, replyMessageAction } from "@/app/actions/messages";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Conversation" };

const CATEGORY_LABELS = {
  general: "Demande générale",
  candidate: "Candidat",
  referee: "Arbitre",
};

export default async function AdminConversationPage({ params, searchParams }) {
  const user = await requireAdmin("messages:read");
  const { id } = await params;
  const query = await searchParams;
  const { success, error } = noticeFromSearchParams(query);
  const data = await getAdminConversation(id);
  if (!data) notFound();
  const { conversation, messages } = data;
  if (!canAccessConversation(user, conversation.category)) notFound();

  await getDb()
    .prepare(
      "UPDATE messages SET read_by_admin_at = ? WHERE conversation_id = ? AND sender_id <> ? AND read_by_admin_at IS NULL",
    )
    .run(nowIso(), id, user.id);

  return (
    <>
      <DashboardTitle
        eyebrow="Messagerie"
        title={conversation.subject}
        lead={`${CATEGORY_LABELS[conversation.category] || conversation.category} · ${conversation.first_name} ${conversation.last_name} · ${formatDateTime(conversation.created_at)}`}
        actions={
          <Link className="button button-outline button-small" href="/admin/messages">
            ← Toutes les conversations
          </Link>
        }
      />
      <Notice success={success} error={error} />

      <div className="thread-panel">
        <div className="thread-messages">
          {messages.map((message) => {
            const mine = message.sender_id === user.id;
            return (
              <article
                className={`message-bubble ${mine ? "message-mine" : "message-theirs"}`}
                key={message.id}
              >
                <div className="message-meta">
                  <strong>
                    {mine
                      ? "Vous"
                      : message.role === "admin"
                        ? "Administration CRA"
                        : `${message.first_name} ${message.last_name}`}
                  </strong>
                  <time dateTime={message.created_at}>
                    {formatDateTime(message.created_at)}
                  </time>
                </div>
                <p className="pre-line">{message.body}</p>
              </article>
            );
          })}
        </div>

        {conversation.status === "open" ? (
          <>
            <form action={replyMessageAction} className="thread-reply">
              <input type="hidden" name="_csrf" value={user.csrf_token} />
              <input
                type="hidden"
                name="_return"
                value={`/admin/messages/${conversation.id}`}
              />
              <input type="hidden" name="conversation_id" value={conversation.id} />
              <div className="field">
                <label htmlFor="admin-reply">Réponse de la CRA *</label>
                <textarea id="admin-reply" name="body" required maxLength={4000} rows={4} />
              </div>
              <div className="button-row">
                <SubmitButton pendingLabel="Envoi…">Répondre</SubmitButton>
                <span className="fine-print">
                  Le compte sera notifié dans son espace.
                </span>
              </div>
            </form>
            <form action={closeConversationAction} className="thread-reply">
              <input type="hidden" name="_csrf" value={user.csrf_token} />
              <input
                type="hidden"
                name="_return"
                value={`/admin/messages/${conversation.id}`}
              />
              <input type="hidden" name="conversation_id" value={conversation.id} />
              <SubmitButton
                className="button button-ghost button-small"
                pendingLabel="Clôture…"
                confirm="Clore cette conversation ? Le compte ne pourra plus y répondre."
              >
                Clore la conversation
              </SubmitButton>
            </form>
          </>
        ) : (
          <p className="thread-reply muted">
            Cette conversation est close. Elle reste consultable dans
            l’historique.
          </p>
        )}
      </div>
    </>
  );
}
