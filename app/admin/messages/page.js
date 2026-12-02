import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import EmptyState from "@/components/empty-state";
import Icon from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { canAccessConversation } from "@/lib/permissions";
import { listAdminConversations } from "@/lib/admin-data";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Messages" };

const CATEGORY_LABELS = {
  general: "Demande générale",
  candidate: "Candidat",
  referee: "Arbitre",
};

export default async function AdminMessagesPage({ searchParams }) {
  const user = await requireAdmin("messages:read");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const categories = ["general", "candidate", "referee"].filter((category) =>
    canAccessConversation(user, category),
  );
  const conversations = await listAdminConversations(categories);

  return (
    <>
      <DashboardTitle
        eyebrow="Messagerie"
        title="Échanges avec les comptes"
        lead="Les conversations sont cloisonnées par catégorie. Chaque responsable ne voit que les échanges relevant de son domaine : candidats, arbitres ou demandes générales."
      />
      <Notice success={success} error={error} />

      {categories.length ? (
        <section className="panel">
          <div className="panel-head">
            <h2>Conversations</h2>
            <span className="badge badge-neutral">{conversations.length}</span>
          </div>
          {conversations.length ? (
            <div className="conversation-list">
              {conversations.map((conversation) => (
                <Link
                  className={`conversation-row ${conversation.unread ? "is-unread" : ""}`}
                  href={`/admin/messages/${conversation.id}`}
                  key={conversation.id}
                >
                  <div>
                    <strong>{conversation.subject}</strong>
                    <p>
                      {conversation.first_name} {conversation.last_name} ·{" "}
                      {CATEGORY_LABELS[conversation.category] || conversation.category}
                    </p>
                    <p>{conversation.last_body || "Aucun message"}</p>
                  </div>
                  <div className="conversation-meta">
                    <time dateTime={conversation.updated_at}>
                      {formatDateTime(conversation.updated_at)}
                    </time>
                    {conversation.unread ? (
                      <span className="count-dot">{conversation.unread}</span>
                    ) : null}
                    <span className={`badge badge-${conversation.status}`}>
                      {conversation.status === "open" ? "Ouverte" : "Close"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="Aucune conversation">
              Les messages envoyés par les candidats et les arbitres de votre
              domaine apparaîtront ici.
            </EmptyState>
          )}
        </section>
      ) : (
        <EmptyState title="Aucun accès à la messagerie">
          Votre rôle administratif ne couvre aucune catégorie de conversation.
        </EmptyState>
      )}

      <div className="rules-panel">
        <h2>Bonnes pratiques</h2>
        <ul>
          <li>Répondre dans le fil existant pour conserver l’historique.</li>
          <li>Ne jamais communiquer de données d’un autre membre.</li>
          <li>Clore une conversation lorsque la demande est traitée.</li>
          <li>Les échanges sont conservés et rattachés au compte concerné.</li>
        </ul>
      </div>

      <p className="fine-print">
        <Icon name="shield" size={14} /> Un responsable des désignations ne peut
        pas ouvrir les conversations des candidats, et inversement.
      </p>
    </>
  );
}
