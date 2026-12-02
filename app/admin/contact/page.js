import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import EmptyState from "@/components/empty-state";
import StatusBadge from "@/components/status-badge";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listAdminContacts } from "@/lib/admin-data";
import { updateContactStatusAction } from "@/app/actions/admin";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Contact" };

const FILTERS = [
  { key: "", label: "Tous" },
  { key: "new", label: "Nouveaux" },
  { key: "read", label: "Lus" },
  { key: "archived", label: "Archivés" },
];

export default async function AdminContactPage({ searchParams }) {
  const user = await requireAdmin("contact:read");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const status = FILTERS.some((item) => item.key === params.statut)
    ? params.statut
    : "";
  const messages = await listAdminContacts(status || null);
  const writable = can(user, "contact:write");

  return (
    <>
      <DashboardTitle
        eyebrow="Contact"
        title="Messages reçus depuis le site"
        lead="Les demandes envoyées via le formulaire public sont conservées ici. Leur traitement est interne : aucun envoi automatique d’e-mail n’est effectué."
      />
      <Notice success={success} error={error} />

      <div className="admin-filters">
        {FILTERS.map((filter) => (
          <Link
            key={filter.key || "all"}
            className={status === filter.key ? "is-active" : ""}
            href={filter.key ? `/admin/contact?statut=${filter.key}` : "/admin/contact"}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {messages.length ? (
        <div className="admin-grid">
          {messages.map((message) => (
            <section className="panel" key={message.id}>
              <div className="panel-head">
                <div>
                  <h2>{message.subject}</h2>
                  <p className="fine-print">
                    {message.name} · {message.email}
                    {message.phone ? ` · ${message.phone}` : ""}
                  </p>
                </div>
                <StatusBadge status={message.status} />
              </div>
              <p className="fine-print">{formatDateTime(message.created_at)}</p>
              <p className="pre-line">{message.message}</p>

              {writable ? (
                <div className="split-actions">
                  {message.status !== "read" ? (
                    <form action={updateContactStatusAction}>
                      <input type="hidden" name="_csrf" value={user.csrf_token} />
                      <input type="hidden" name="_return" value="/admin/contact" />
                      <input type="hidden" name="contact_id" value={message.id} />
                      <input type="hidden" name="status" value="read" />
                      <SubmitButton
                        className="button button-outline button-small"
                        pendingLabel="…"
                      >
                        Marquer comme lu
                      </SubmitButton>
                    </form>
                  ) : null}
                  {message.status !== "archived" ? (
                    <form action={updateContactStatusAction}>
                      <input type="hidden" name="_csrf" value={user.csrf_token} />
                      <input type="hidden" name="_return" value="/admin/contact" />
                      <input type="hidden" name="contact_id" value={message.id} />
                      <input type="hidden" name="status" value="archived" />
                      <SubmitButton
                        className="button button-ghost button-small"
                        pendingLabel="…"
                      >
                        Archiver
                      </SubmitButton>
                    </form>
                  ) : (
                    <form action={updateContactStatusAction}>
                      <input type="hidden" name="_csrf" value={user.csrf_token} />
                      <input type="hidden" name="_return" value="/admin/contact" />
                      <input type="hidden" name="contact_id" value={message.id} />
                      <input type="hidden" name="status" value="new" />
                      <SubmitButton
                        className="button button-ghost button-small"
                        pendingLabel="…"
                      >
                        Rouvrir
                      </SubmitButton>
                    </form>
                  )}
                  <a className="button button-ghost button-small" href={`mailto:${message.email}`}>
                    Répondre par e-mail
                  </a>
                </div>
              ) : null}
            </section>
          ))}
        </div>
      ) : (
        <EmptyState title="Aucun message">
          Aucune demande ne correspond à ce filtre. Les messages du formulaire
          de contact public apparaissent ici.
        </EmptyState>
      )}
    </>
  );
}
