import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import StatusBadge from "@/components/status-badge";
import Icon from "@/components/icons";
import { requireReferee } from "@/lib/auth";
import { refereeAvailability } from "@/lib/referee-data";
import { deleteAvailabilityAction, saveAvailabilityAction } from "@/app/actions/referee";
import { addDaysToDay, canSetAvailability, dayInAbidjan, formatDate } from "@/lib/dates";
import { noticeFromSearchParams } from "@/lib/action-helpers";

export const metadata = { title: "Mes disponibilités" };

export default async function AvailabilityPage({ searchParams }) {
  const user = await requireReferee();
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const today = dayInAbidjan();
  const minDay = addDaysToDay(today, 7);
  const records = await refereeAvailability(user.id, today);
  const available = records.filter((item) => item.status === "available").length;
  const unavailable = records.filter((item) => item.status === "unavailable").length;

  return (
    <>
      <DashboardTitle
        eyebrow="Disponibilités"
        title="Déclarer mes disponibilités"
        lead="Une disponibilité est indicative et ne vaut pas confirmation d’une désignation. La clôture est fixée à J-7."
      />
      <Notice success={success} error={error} />

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Dates disponibles</span>
          <strong>{available}</strong>
          <span className="stat-foot">Déclarations à venir</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Dates indisponibles</span>
          <strong>{unavailable}</strong>
          <span className="stat-foot">Déclarations à venir</span>
        </div>
        <div className="stat-card stat-card-accent">
          <span className="stat-label">Clôture</span>
          <strong>J-7</strong>
          <span className="stat-foot">Les dates à moins de 7 jours ne sont plus modifiables.</span>
        </div>
      </div>

      <div className="dashboard-columns">
        <section className="panel">
          <h2>Déclarer une date</h2>
          <p className="form-intro">
            Sélectionnez une date à partir du {formatDate(`${minDay}T00:00:00Z`)}.
            La modification est possible jusqu’à J-7.
          </p>
          <form action={saveAvailabilityAction} className="form-stack">
            <input type="hidden" name="_csrf" value={user.csrf_token} />
            <input type="hidden" name="_return" value="/arbitre/disponibilites" />
            <div className="field">
              <label htmlFor="availability-day">Date *</label>
              <input id="availability-day" name="day" type="date" min={minDay} required />
            </div>
            <fieldset className="radio-row">
              <legend>Disponibilité *</legend>
              <label><input type="radio" name="status" value="available" defaultChecked /> Disponible</label>
              <label><input type="radio" name="status" value="unavailable" /> Indisponible</label>
            </fieldset>
            <div className="field">
              <label htmlFor="availability-note">Précision</label>
              <input id="availability-note" name="note" maxLength={500} placeholder="Facultatif" />
            </div>
            <SubmitButton pendingLabel="Enregistrement…">Enregistrer la disponibilité</SubmitButton>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Mes déclarations</h2>
            <span className="badge badge-neutral">{records.length}</span>
          </div>
          {records.length ? (
            <div className="availability-list">
              {records.map((record) => (
                <div className="availability-row" key={record.id}>
                  <div className="availability-date">
                    <strong>{new Date(`${record.day}T00:00:00Z`).getUTCDate()}</strong>
                    <span>
                      {new Intl.DateTimeFormat("fr-FR", {
                        month: "short",
                        year: "numeric",
                        timeZone: "Africa/Abidjan",
                      }).format(new Date(`${record.day}T00:00:00Z`))}
                    </span>
                  </div>
                  <div className="availability-body">
                    <StatusBadge
                      status={record.status === "available" ? "confirmed" : "unavailable"}
                      label={record.status === "available" ? "Disponible" : "Indisponible"}
                    />
                    {record.note ? <p>{record.note}</p> : null}
                  </div>
                  {canSetAvailability(record.day) ? (
                    <form action={deleteAvailabilityAction}>
                      <input type="hidden" name="_csrf" value={user.csrf_token} />
                      <input type="hidden" name="_return" value="/arbitre/disponibilites" />
                      <input type="hidden" name="availability_id" value={record.id} />
                      <SubmitButton className="button button-ghost button-small" pendingLabel="…" confirm="Supprimer cette déclaration ?">
                        Supprimer
                      </SubmitButton>
                    </form>
                  ) : (
                    <span className="lock-label"><Icon name="clock" size={14} /> Close</span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">Aucune disponibilité déclarée pour une date à venir.</p>
          )}
        </section>
      </div>

      <div className="rules-panel">
        <h2>À savoir</h2>
        <ul>
          <li>La déclaration de disponibilité ne constitue pas une confirmation de désignation.</li>
          <li>Après publication d’une désignation, la réponse se fait depuis la page de la désignation.</li>
          <li>Une indisponibilité signalée après publication doit être motivée.</li>
          <li>Les urgences signalées après la limite de 48 h sont visibles uniquement par les administrateurs concernés.</li>
        </ul>
      </div>
    </>
  );
}
