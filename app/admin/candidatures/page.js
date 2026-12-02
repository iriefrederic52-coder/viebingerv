import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import EmptyState from "@/components/empty-state";
import StatusBadge from "@/components/status-badge";
import Icon from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listAdminApplications } from "@/lib/admin-data";
import { reviewApplicationAction } from "@/app/actions/admin";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Candidatures" };

const FILTERS = [
  { key: "", label: "Toutes" },
  { key: "pending", label: "En attente" },
  { key: "accepted", label: "Acceptées" },
  { key: "rejected", label: "Refusées" },
];

export default async function AdminApplicationsPage({ searchParams }) {
  const user = await requireAdmin("applications:read");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const status = FILTERS.some((item) => item.key === params.statut)
    ? params.statut
    : "";
  const applications = await listAdminApplications(status || null);
  const reviewable = can(user, "applications:review");

  return (
    <>
      <DashboardTitle
        eyebrow="Candidatures"
        title="Instruction des candidatures"
        lead="Chaque candidat suit l’état de son dossier. L’acceptation d’une candidature ne crée jamais à elle seule un statut d’arbitre : la fonction et le grade sont attribués séparément par la CRA dans « Membres »."
      />
      <Notice success={success} error={error} />

      <div className="admin-filters">
        {FILTERS.map((filter) => (
          <Link
            key={filter.key || "all"}
            className={status === filter.key ? "is-active" : ""}
            href={filter.key ? `/admin/candidatures?statut=${filter.key}` : "/admin/candidatures"}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {applications.length ? (
        <div className="admin-grid">
          {applications.map((application) => (
            <section className="panel" key={application.id}>
              <div className="panel-head">
                <div>
                  <h2>
                    {application.first_name} {application.last_name}
                  </h2>
                  <p className="fine-print">
                    {application.email}
                    {application.phone ? ` · ${application.phone}` : ""}
                  </p>
                </div>
                <StatusBadge status={application.status} />
              </div>

              <dl className="detail-list">
                <div>
                  <dt>Dossier déposé</dt>
                  <dd>{formatDateTime(application.created_at)}</dd>
                </div>
                <div>
                  <dt>Dernière mise à jour</dt>
                  <dd>{formatDateTime(application.updated_at)}</dd>
                </div>
              </dl>

              <h3>Motivation</h3>
              <p className="pre-line fine-print">{application.motivation}</p>

              {application.experience ? (
                <>
                  <h3>Expérience déclarée</h3>
                  <p className="pre-line fine-print">{application.experience}</p>
                </>
              ) : null}

              {application.document_id ? (
                <p>
                  <a
                    className="file-chip"
                    href={`/api/documents/${application.document_id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Icon name="file" size={16} />
                    {application.document_name || "Pièce jointe"}
                  </a>
                </p>
              ) : (
                <p className="fine-print">Aucune pièce jointe au dossier.</p>
              )}

              {application.review_note ? (
                <div className="review-note">
                  <strong>Note d’instruction</strong>
                  <p className="pre-line">{application.review_note}</p>
                </div>
              ) : null}

              {reviewable ? (
                <form action={reviewApplicationAction} className="admin-form">
                  <input type="hidden" name="_csrf" value={user.csrf_token} />
                  <input
                    type="hidden"
                    name="_return"
                    value={status ? `/admin/candidatures?statut=${status}` : "/admin/candidatures"}
                  />
                  <input type="hidden" name="application_id" value={application.id} />
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor={`decision-${application.id}`}>Décision</label>
                      <select
                        id={`decision-${application.id}`}
                        name="decision"
                        defaultValue={application.status}
                        required
                      >
                        <option value="pending">Remettre en instruction</option>
                        <option value="accepted">Accepter</option>
                        <option value="rejected">Refuser</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor={`note-${application.id}`}>Motif / note</label>
                      <input
                        id={`note-${application.id}`}
                        name="review_note"
                        maxLength={2000}
                        placeholder="Obligatoire en cas de refus"
                      />
                    </div>
                  </div>
                  <SubmitButton pendingLabel="Enregistrement…">
                    Enregistrer la décision
                  </SubmitButton>
                </form>
              ) : (
                <p className="admin-note">
                  Votre rôle permet de consulter les candidatures, mais pas de
                  prendre la décision.
                </p>
              )}
            </section>
          ))}
        </div>
      ) : (
        <EmptyState title="Aucune candidature">
          Aucune candidature ne correspond à ce filtre. Les dossiers déposés
          par les candidats apparaissent ici dès leur création.
        </EmptyState>
      )}

      <div className="rules-panel">
        <h2>Rappel</h2>
        <ul>
          <li>Un compte candidat ne donne aucun droit d’arbitrage.</li>
          <li>L’acceptation du dossier ne vaut pas validation du compte arbitre.</li>
          <li>La fonction (central / assistant) et le grade sont attribués par la CRA.</li>
          <li>Le candidat reçoit une notification interne à chaque décision.</li>
        </ul>
      </div>
    </>
  );
}
