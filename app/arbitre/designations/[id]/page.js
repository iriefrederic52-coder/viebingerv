import Link from "next/link";
import { notFound } from "next/navigation";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import StatusBadge from "@/components/status-badge";
import SubmitButton from "@/components/submit-button";
import Icon from "@/components/icons";
import { requireReferee } from "@/lib/auth";
import { getRefereeDesignation } from "@/lib/referee-data";
import { respondDesignationAction, submitScoreAction } from "@/app/actions/referee";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime, hoursUntil } from "@/lib/dates";
import { REFEREE_FUNCTIONS } from "@/lib/constants";

export const metadata = { title: "Détail de la désignation" };

export default async function DesignationDetailPage({ params, searchParams }) {
  const user = await requireReferee();
  const { id } = await params;
  const query = await searchParams;
  const { success, error } = noticeFromSearchParams(query);
  const designation = await getRefereeDesignation(id, user.id);
  if (!designation) notFound();

  const hours = hoursUntil(designation.kickoff_at);
  const started = hours <= 0;
  const answerable = ["pending", "confirmed"].includes(designation.status) && !started;
  const ordinaryAllowed = answerable && hours >= 48;
  const urgentAllowed = answerable && hours < 48;
  const scoreAllowed =
    designation.referee_role === "central" &&
    started &&
    designation.status === "confirmed" &&
    !["approved", "pending"].includes(designation.score_status) &&
    designation.match_status === "published";

  return (
    <>
      <DashboardTitle
        eyebrow="Désignation"
        title={`${designation.home_team} – ${designation.away_team}`}
        lead={`${designation.competition} · ${formatDateTime(designation.kickoff_at)}`}
        actions={<Link className="button button-outline button-small" href="/arbitre/designations">← Mes désignations</Link>}
      />
      <Notice success={success} error={error} />

      <div className="detail-hero">
        <div className="detail-hero-main">
          <div className="meta-row">
            <span className="tag">{designation.competition}</span>
            <StatusBadge status={designation.status} />
            <span className="role-pill">{REFEREE_FUNCTIONS[designation.referee_role]}</span>
          </div>
          <h2>{designation.home_team} <span>vs</span> {designation.away_team}</h2>
          <div className="detail-facts">
            <span><Icon name="calendar" size={17} />{formatDateTime(designation.kickoff_at)}</span>
            <span><Icon name="map" size={17} />{designation.venue}</span>
          </div>
        </div>
        <div className="detail-hero-side">
          <span className="detail-label">Temps restant</span>
          <strong>{started ? "Rencontre passée" : hours < 48 ? `${Math.max(1, Math.round(hours))} h` : `${Math.ceil(hours / 24)} jours`}</strong>
          <small>{started ? "La réponse n’est plus possible." : hours < 48 ? "Fenêtre des urgences" : "Réponse attendue"}</small>
        </div>
      </div>

      {designation.notes ? (
        <div className="panel">
          <h2>Consignes de la CRA</h2>
          <p className="pre-line">{designation.notes}</p>
        </div>
      ) : null}

      {answerable ? (
        <div className="response-grid">
          <section className="panel">
            <h2>Confirmer ma participation</h2>
            <p>
              En confirmant, vous vous engagez à assurer la rencontre à la date,
              l’heure et au lieu indiqués.
            </p>
            <form action={respondDesignationAction}>
              <input type="hidden" name="_csrf" value={user.csrf_token} />
              <input type="hidden" name="_return" value={`/arbitre/designations/${designation.id}`} />
              <input type="hidden" name="designation_id" value={designation.id} />
              <input type="hidden" name="response" value="confirm" />
              <SubmitButton pendingLabel="Confirmation…">Confirmer ma présence</SubmitButton>
            </form>
          </section>

          <section className="panel">
            <h2>{ordinaryAllowed ? "Signaler une indisponibilité" : "Signaler une urgence"}</h2>
            {ordinaryAllowed ? (
              <>
                <p>
                  Une indisponibilité ordinaire est possible jusqu’à 48 heures
                  avant le match. Le responsable des désignations sera notifié
                  et choisira un remplaçant.
                </p>
                <form action={respondDesignationAction} className="form-stack">
                  <input type="hidden" name="_csrf" value={user.csrf_token} />
                  <input type="hidden" name="_return" value={`/arbitre/designations/${designation.id}`} />
                  <input type="hidden" name="designation_id" value={designation.id} />
                  <input type="hidden" name="response" value="unavailable" />
                  <div className="field">
                    <label htmlFor="ordinary-reason">Motif *</label>
                    <textarea id="ordinary-reason" name="reason" required minLength={10} maxLength={1000} rows={3} />
                  </div>
                  <SubmitButton className="button button-outline" pendingLabel="Envoi…">
                    Signaler mon indisponibilité
                  </SubmitButton>
                </form>
              </>
            ) : (
              <>
                <p>
                  La limite de 48 heures est dépassée. Seule une urgence
                  (maladie, accident ou événement grave) peut être signalée. Le
                  responsable des désignations sera alerté immédiatement.
                </p>
                <form action={respondDesignationAction} className="form-stack">
                  <input type="hidden" name="_csrf" value={user.csrf_token} />
                  <input type="hidden" name="_return" value={`/arbitre/designations/${designation.id}`} />
                  <input type="hidden" name="designation_id" value={designation.id} />
                  <input type="hidden" name="response" value="urgent" />
                  <div className="field">
                    <label htmlFor="urgent-reason">Motif de l’urgence *</label>
                    <textarea id="urgent-reason" name="reason" required minLength={10} maxLength={1000} rows={3} />
                  </div>
                  <SubmitButton className="button button-danger" pendingLabel="Envoi…">
                    Signaler une urgence
                  </SubmitButton>
                </form>
              </>
            )}
          </section>
        </div>
      ) : null}

      {!started && !answerable ? (
        <div className="panel">
          <h2>Réponse enregistrée</h2>
          {designation.status === "unavailable" ? (
            <div className="review-note">
              <strong>Indisponibilité {designation.unavailable_type === "urgent" ? "urgente" : "ordinaire"}</strong>
              <p>{designation.unavailable_reason}</p>
            </div>
          ) : (
            <p>
              Cette désignation a été remplacée. Le responsable des
              désignations a organisé la suite.
            </p>
          )}
        </div>
      ) : null}

      {started ? (
        <section className="panel">
          <div className="panel-head">
            <h2>Score de la rencontre</h2>
            {designation.score_status ? <StatusBadge status={designation.score_status} /> : null}
          </div>
          {designation.score_status === "approved" ? (
            <div className="score-display">
              <span>{designation.home_team}</span>
              <strong>{designation.home_score} – {designation.away_score}</strong>
              <span>{designation.away_team}</span>
              <p>Score validé par la CRA.</p>
            </div>
          ) : scoreAllowed ? (
            <>
              <p>
                Le score saisi reste privé jusqu’à validation par un
                administrateur. Seul l’arbitre central désigné peut le
                soumettre.
              </p>
              <form action={submitScoreAction} className="form-stack">
                <input type="hidden" name="_csrf" value={user.csrf_token} />
                <input type="hidden" name="_return" value={`/arbitre/designations/${designation.id}`} />
                <input type="hidden" name="designation_id" value={designation.id} />
                <div className="score-input-row">
                  <div className="field">
                    <label htmlFor="home-score">{designation.home_team} *</label>
                    <input id="home-score" name="home_score" type="number" min="0" max="99" required defaultValue={designation.home_score ?? ""} />
                  </div>
                  <span className="score-separator">–</span>
                  <div className="field">
                    <label htmlFor="away-score">{designation.away_team} *</label>
                    <input id="away-score" name="away_score" type="number" min="0" max="99" required defaultValue={designation.away_score ?? ""} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="score-notes">Observations</label>
                  <textarea id="score-notes" name="notes" maxLength={2000} rows={3} defaultValue={designation.score_notes || ""} />
                </div>
                <SubmitButton pendingLabel="Transmission…">
                  {designation.score_status === "rejected" ? "Soumettre à nouveau" : "Transmettre le score"}
                </SubmitButton>
              </form>
            </>
          ) : designation.score_status === "pending" ? (
            <p>Votre score est en attente de validation par la CRA.</p>
          ) : designation.referee_role === "assistant" ? (
            <p>La saisie du score est réservée à l’arbitre central désigné.</p>
          ) : (
            <p>
              Aucun score ne peut être saisi : la participation doit avoir été
              confirmée et la rencontre doit être terminée.
            </p>
          )}
        </section>
      ) : null}

      <div className="rules-panel">
        <h2>Règles de réponse</h2>
        <ul>
          <li>La disponibilité déclarée à J-7 est indicative et ne vaut pas confirmation.</li>
          <li>Après publication, vous devez confirmer ou signaler votre indisponibilité.</li>
          <li>Une indisponibilité ordinaire est possible jusqu’à 48 h avant le match.</li>
          <li>Après cette limite, seule une urgence motivée peut être signalée.</li>
          <li>Les indisponibilités tardives et urgences sont visibles uniquement par les administrateurs concernés.</li>
        </ul>
      </div>
    </>
  );
}
