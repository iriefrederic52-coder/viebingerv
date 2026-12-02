import Link from "next/link";
import { notFound } from "next/navigation";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import StatusBadge from "@/components/status-badge";
import Icon from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getAdminMatch, listActiveReferees } from "@/lib/admin-data";
import {
  addDesignationAction,
  cancelMatchAction,
  publishMatchAction,
  removeDesignationAction,
  replaceDesignationAction,
  saveMatchAction,
} from "@/app/actions/admin";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime, formatDateTimeInput } from "@/lib/dates";
import { REFEREE_FUNCTIONS } from "@/lib/constants";

export const metadata = { title: "Fiche de désignation" };

export default async function AdminDesignationDetailPage({ params, searchParams }) {
  const user = await requireAdmin("designations:read");
  const { id } = await params;
  const query = await searchParams;
  const { success, error } = noticeFromSearchParams(query);
  const data = await getAdminMatch(id);
  if (!data) notFound();
  const { match, designations } = data;
  const referees = await listActiveReferees();
  const designatedIds = new Set(designations.map((item) => item.referee_id));
  const availableReferees = referees.filter((referee) => !designatedIds.has(referee.id));
  const writable = can(user, "designations:write");
  const canPublish = can(user, "designations:publish");
  const activeDesignations = designations.filter((item) => item.status !== "replaced");

  return (
    <>
      <DashboardTitle
        eyebrow="Désignation"
        title={`${match.home_team} – ${match.away_team}`}
        lead={`${match.competition} · ${formatDateTime(match.kickoff_at)} · ${match.venue}`}
        actions={
          <Link className="button button-outline button-small" href="/admin/designations">
            ← Toutes les rencontres
          </Link>
        }
      />
      <Notice success={success} error={error} />

      <div className="detail-hero">
        <div className="detail-hero-main">
          <div className="meta-row">
            <StatusBadge status={match.status} />
            <span className="tag">{match.competition}</span>
          </div>
          <h2>
            {match.home_team} <span>vs</span> {match.away_team}
          </h2>
          <div className="detail-facts">
            <span>
              <Icon name="calendar" size={17} />
              {formatDateTime(match.kickoff_at)}
            </span>
            <span>
              <Icon name="map" size={17} />
              {match.venue}
            </span>
            <span>
              <Icon name="users" size={17} />
              {activeDesignations.length} arbitre{activeDesignations.length > 1 ? "s" : ""}
            </span>
          </div>
        </div>
        <div className="detail-hero-side">
          <span className="detail-label">Publication</span>
          <strong>{match.published_at ? "Publiée" : "Brouillon"}</strong>
          <small>
            {match.published_at
              ? `le ${formatDateTime(match.published_at)}`
              : "Les arbitres ne sont pas encore notifiés"}
          </small>
        </div>
      </div>

      {writable && match.status === "draft" ? (
        <section className="panel">
          <h2>Modifier la rencontre</h2>
          <form action={saveMatchAction} className="admin-form">
            <input type="hidden" name="_csrf" value={user.csrf_token} />
            <input type="hidden" name="_return" value={`/admin/designations/${match.id}`} />
            <input type="hidden" name="match_id" value={match.id} />
            <div className="field-row">
              <div className="field">
                <label htmlFor="edit-competition">Compétition *</label>
                <input
                  id="edit-competition"
                  name="competition"
                  required
                  minLength={2}
                  maxLength={120}
                  defaultValue={match.competition}
                />
              </div>
              <div className="field">
                <label htmlFor="edit-kickoff">Date et heure (Abidjan) *</label>
                <input
                  id="edit-kickoff"
                  name="kickoff_at"
                  type="datetime-local"
                  required
                  defaultValue={formatDateTimeInput(match.kickoff_at)}
                />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="edit-home">Équipe recevante *</label>
                <input id="edit-home" name="home_team" required minLength={2} maxLength={120} defaultValue={match.home_team} />
              </div>
              <div className="field">
                <label htmlFor="edit-away">Équipe visiteuse *</label>
                <input id="edit-away" name="away_team" required minLength={2} maxLength={120} defaultValue={match.away_team} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="edit-venue">Lieu *</label>
              <input id="edit-venue" name="venue" required minLength={2} maxLength={160} defaultValue={match.venue} />
            </div>
            <div className="field">
              <label htmlFor="edit-notes">Consignes aux arbitres</label>
              <textarea id="edit-notes" name="notes" maxLength={2000} rows={3} defaultValue={match.notes || ""} />
            </div>
            <SubmitButton pendingLabel="Enregistrement…">Enregistrer les modifications</SubmitButton>
          </form>
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-head">
          <h2>Arbitres désignés</h2>
          <span className="badge badge-neutral">{activeDesignations.length}</span>
        </div>

        {designations.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Arbitre</th>
                  <th>Fonction</th>
                  <th>Réponse</th>
                  <th>Motif / urgence</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {designations.map((designation) => (
                  <tr key={designation.id}>
                    <td data-label="Arbitre">
                      <strong>
                        {designation.first_name} {designation.last_name}
                      </strong>
                      <br />
                      <small>{designation.email}</small>
                      {designation.replacement_for_id ? (
                        <>
                          <br />
                          <span className="badge badge-replaced">Remplacement</span>
                        </>
                      ) : null}
                    </td>
                    <td data-label="Fonction">
                      {REFEREE_FUNCTIONS[designation.referee_role]}
                    </td>
                    <td data-label="Réponse">
                      <StatusBadge status={designation.status} />
                      {designation.responded_at ? (
                        <>
                          <br />
                          <small>{formatDateTime(designation.responded_at)}</small>
                        </>
                      ) : null}
                    </td>
                    <td data-label="Motif">
                      {designation.unavailable_reason ? (
                        <>
                          {designation.unavailable_type === "urgent" ? (
                            <span className="urgent-flag">URGENCE — </span>
                          ) : null}
                          <span className="fine-print">
                            {designation.unavailable_reason}
                          </span>
                        </>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td data-label="Action">
                      {writable && match.status === "draft" ? (
                        <form action={removeDesignationAction}>
                          <input type="hidden" name="_csrf" value={user.csrf_token} />
                          <input type="hidden" name="_return" value={`/admin/designations/${match.id}`} />
                          <input type="hidden" name="designation_id" value={designation.id} />
                          <SubmitButton
                            className="button button-ghost button-small"
                            pendingLabel="…"
                            confirm="Retirer cet arbitre de la rencontre ?"
                          >
                            Retirer
                          </SubmitButton>
                        </form>
                      ) : designatedIds.size && match.status === "published" && designation.status !== "replaced" && availableReferees.length ? (
                        <form action={replaceDesignationAction} className="compact-form">
                          <input type="hidden" name="_csrf" value={user.csrf_token} />
                          <input type="hidden" name="_return" value={`/admin/designations/${match.id}`} />
                          <input type="hidden" name="designation_id" value={designation.id} />
                          <div className="field">
                            <label htmlFor={`replace-${designation.id}`}>Remplaçant</label>
                            <select id={`replace-${designation.id}`} name="referee_id" required>
                              <option value="">Choisir…</option>
                              {availableReferees.map((referee) => (
                                <option key={referee.id} value={referee.id}>
                                  {referee.last_name} {referee.first_name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <SubmitButton
                            className="button button-outline button-small"
                            pendingLabel="…"
                            confirm="Confirmer le remplacement ? L’arbitre initial sera marqué comme remplacé et le nouveau sera notifié."
                          >
                            Remplacer
                          </SubmitButton>
                        </form>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">Aucun arbitre n’est encore affecté à cette rencontre.</p>
        )}

        {writable && match.status !== "cancelled" && availableReferees.length ? (
          <form action={addDesignationAction} className="compact-form">
            <input type="hidden" name="_csrf" value={user.csrf_token} />
            <input type="hidden" name="_return" value={`/admin/designations/${match.id}`} />
            <input type="hidden" name="match_id" value={match.id} />
            <div className="field">
              <label htmlFor="add-referee">Ajouter un arbitre validé</label>
              <select id="add-referee" name="referee_id" required>
                <option value="">Choisir…</option>
                {availableReferees.map((referee) => (
                  <option key={referee.id} value={referee.id}>
                    {referee.last_name} {referee.first_name}
                    {referee.grade ? ` · ${referee.grade}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="add-role">Fonction</label>
              <select id="add-role" name="referee_role" required>
                <option value="central">Arbitre central</option>
                <option value="assistant">Arbitre assistant</option>
              </select>
            </div>
            <SubmitButton className="button button-primary button-small" pendingLabel="Ajout…">
              Ajouter
            </SubmitButton>
          </form>
        ) : null}

        {!availableReferees.length && writable ? (
          <p className="admin-note">
            Aucun autre arbitre validé n’est disponible. Validez les comptes
            arbitres dans « Membres » ou vérifiez les personnes déjà désignées.
          </p>
        ) : null}
      </section>

      {match.notes ? (
        <section className="panel">
          <h2>Consignes enregistrées</h2>
          <p className="pre-line">{match.notes}</p>
        </section>
      ) : null}

      {canPublish && match.status !== "cancelled" ? (
        <section className="panel">
          <h2>Publication et suivi</h2>
          <p className="fine-print">
            La publication notifie chaque arbitre désigné dans son espace. Aucun
            e-mail ou SMS externe n’est envoyé par la plateforme tant que ce
            service n’est pas configuré.
          </p>
          <div className="split-actions">
            {match.status === "draft" ? (
              <form action={publishMatchAction}>
                <input type="hidden" name="_csrf" value={user.csrf_token} />
                <input type="hidden" name="_return" value={`/admin/designations/${match.id}`} />
                <input type="hidden" name="match_id" value={match.id} />
                <SubmitButton
                  pendingLabel="Publication…"
                  confirm="Publier la désignation et notifier les arbitres ?"
                >
                  Publier la désignation
                </SubmitButton>
              </form>
            ) : (
              <span className="badge badge-published">Désignation publiée</span>
            )}
            <form action={cancelMatchAction}>
              <input type="hidden" name="_csrf" value={user.csrf_token} />
              <input type="hidden" name="_return" value={`/admin/designations/${match.id}`} />
              <input type="hidden" name="match_id" value={match.id} />
              <SubmitButton
                className="button button-danger button-small"
                pendingLabel="Annulation…"
                confirm="Annuler cette rencontre ? Les arbitres concernés seront notifiés."
              >
                Annuler la rencontre
              </SubmitButton>
            </form>
          </div>
        </section>
      ) : null}

      <div className="rules-panel">
        <h2>Règles de remplacement</h2>
        <ul>
          <li>Le remplacement crée une nouvelle désignation liée à la précédente.</li>
          <li>L’arbitre remplaçant doit confirmer sa participation.</li>
          <li>Le remplaçant suit les mêmes règles de réponse et de délai.</li>
          <li>Les urgences et indisponibilités tardives ne sont visibles que par les administrateurs concernés.</li>
        </ul>
      </div>
    </>
  );
}
