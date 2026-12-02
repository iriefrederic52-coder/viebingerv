import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import EmptyState from "@/components/empty-state";
import StatusBadge from "@/components/status-badge";
import Icon from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listAdminScores } from "@/lib/admin-data";
import { reviewScoreAction } from "@/app/actions/admin";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";
import { REFEREE_FUNCTIONS } from "@/lib/constants";

export const metadata = { title: "Scores" };

const FILTERS = [
  { key: "", label: "Tous" },
  { key: "pending", label: "À valider" },
  { key: "approved", label: "Approuvés" },
  { key: "rejected", label: "Refusés" },
];

export default async function AdminScoresPage({ searchParams }) {
  const user = await requireAdmin("scores:read");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const status = FILTERS.some((item) => item.key === params.statut)
    ? params.statut
    : "";
  const scores = await listAdminScores(status || null);
  const reviewable = can(user, "scores:review");

  return (
    <>
      <DashboardTitle
        eyebrow="Scores"
        title="Contrôle des scores"
        lead="Les scores transmis par les arbitres centraux restent privés jusqu’à leur validation par la CRA. Un score refusé n’apparaît jamais dans l’historique public."
      />
      <Notice success={success} error={error} />

      <div className="admin-filters">
        {FILTERS.map((filter) => (
          <Link
            key={filter.key || "all"}
            className={status === filter.key ? "is-active" : ""}
            href={filter.key ? `/admin/scores?statut=${filter.key}` : "/admin/scores"}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Scores transmis</h2>
          <span className="badge badge-neutral">{scores.length}</span>
        </div>

        {scores.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rencontre</th>
                  <th>Compétition</th>
                  <th>Score</th>
                  <th>Arbitre</th>
                  <th>Transmis le</th>
                  <th>Statut</th>
                  <th>Décision</th>
                </tr>
              </thead>
              <tbody>
                {scores.map((score) => (
                  <tr key={score.id}>
                    <td data-label="Rencontre">
                      <strong>
                        {score.home_team} – {score.away_team}
                      </strong>
                      <br />
                      <small>{score.venue}</small>
                    </td>
                    <td data-label="Compétition">
                      {score.competition}
                      <br />
                      <small>{formatDateTime(score.kickoff_at)}</small>
                    </td>
                    <td data-label="Score">
                      <span className="score-cell">
                        {score.home_score} – {score.away_score}
                      </span>
                    </td>
                    <td data-label="Arbitre">
                      {score.first_name} {score.last_name}
                      <br />
                      <small>{REFEREE_FUNCTIONS[score.referee_role] || score.referee_role}</small>
                    </td>
                    <td data-label="Transmis le">{formatDateTime(score.submitted_at)}</td>
                    <td data-label="Statut">
                      <StatusBadge status={score.status} />
                    </td>
                    <td data-label="Décision">
                      {reviewable && score.status === "pending" ? (
                        <div className="split-actions">
                          <form action={reviewScoreAction} className="admin-form">
                            <input type="hidden" name="_csrf" value={user.csrf_token} />
                            <input type="hidden" name="_return" value="/admin/scores?statut=pending" />
                            <input type="hidden" name="score_id" value={score.id} />
                            <input type="hidden" name="decision" value="approved" />
                            <div className="field">
                              <label htmlFor={`approve-note-${score.id}`}>Note (facultative)</label>
                              <input
                                id={`approve-note-${score.id}`}
                                name="review_note"
                                maxLength={1000}
                                placeholder="Observation interne"
                              />
                            </div>
                            <SubmitButton
                              className="button button-primary button-small"
                              pendingLabel="Validation…"
                              confirm="Approuver ce score ? Il sera visible dans les résultats publics."
                            >
                              Approuver
                            </SubmitButton>
                          </form>
                          <form action={reviewScoreAction} className="admin-form">
                            <input type="hidden" name="_csrf" value={user.csrf_token} />
                            <input type="hidden" name="_return" value="/admin/scores?statut=pending" />
                            <input type="hidden" name="score_id" value={score.id} />
                            <input type="hidden" name="decision" value="rejected" />
                            <div className="field">
                              <label htmlFor={`reject-note-${score.id}`}>Motif du refus *</label>
                              <input
                                id={`reject-note-${score.id}`}
                                name="review_note"
                                required
                                maxLength={1000}
                                placeholder="Ex. score incohérent avec la feuille de match"
                              />
                            </div>
                            <SubmitButton
                              className="button button-danger button-small"
                              pendingLabel="Refus…"
                              confirm="Refuser ce score ? L’arbitre pourra le soumettre à nouveau."
                            >
                              Refuser
                            </SubmitButton>
                          </form>
                        </div>
                      ) : score.review_note ? (
                        <div>
                          <span className="fine-print">{score.review_note}</span>
                          {score.reviewed_at ? (
                            <>
                              <br />
                              <small>le {formatDateTime(score.reviewed_at)}</small>
                            </>
                          ) : null}
                        </div>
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
          <EmptyState title="Aucun score">
            Aucun score ne correspond à ce filtre. Les scores apparaissent ici
            dès qu’un arbitre central les transmet après la rencontre.
          </EmptyState>
        )}
      </section>

      <div className="rules-panel">
        <h2>Règle de publication</h2>
        <ul>
          <li>Un score est d’abord en attente : il n’est visible que dans cet espace.</li>
          <li>Seul un administrateur habilité peut l’approuver ou le refuser.</li>
          <li>Un score approuvé apparaît dans « Résultats » et dans l’historique de l’arbitre.</li>
          <li>Un score refusé reste privé et peut être corrigé puis soumis à nouveau.</li>
        </ul>
      </div>

      <p className="fine-print">
        <Icon name="shield" size={14} /> Chaque décision est consignée dans le
        journal administratif avec l’auteur, l’action, la date et l’objet
        concerné.
      </p>
    </>
  );
}
