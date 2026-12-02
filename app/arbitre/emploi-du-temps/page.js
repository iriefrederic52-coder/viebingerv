import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import StatusBadge from "@/components/status-badge";
import EmptyState from "@/components/empty-state";
import Icon from "@/components/icons";
import { requireReferee } from "@/lib/auth";
import { upcomingDesignations } from "@/lib/referee-data";
import { formatDateTime, relativeDeadline } from "@/lib/dates";
import { REFEREE_FUNCTIONS } from "@/lib/constants";

export const metadata = { title: "Emploi du temps" };

export default async function SchedulePage() {
  const user = await requireReferee();
  const designations = await upcomingDesignations(user.id, 80);
  const confirmed = designations.filter((item) => item.status === "confirmed");
  const pending = designations.filter((item) => item.status === "pending");

  return (
    <>
      <DashboardTitle
        eyebrow="Emploi du temps"
        title="Mon calendrier d’arbitrage"
        lead="Les rencontres publiées et vos réponses. Seule une désignation confirmée est certaine."
      />

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Confirmées</span>
          <strong>{confirmed.length}</strong>
          <span className="stat-foot">Rencontres à venir</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">En attente</span>
          <strong>{pending.length}</strong>
          <span className="stat-foot">Réponse à apporter</span>
        </div>
        <div className="stat-card stat-card-accent">
          <span className="stat-label">Prochaine</span>
          <strong>{designations[0] ? new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", timeZone: "Africa/Abidjan" }).format(new Date(designations[0].kickoff_at)) : "—"}</strong>
          <span className="stat-foot">{designations[0] ? designations[0].competition : "Aucune désignation"}</span>
        </div>
      </div>

      {designations.length ? (
        <div className="timeline">
          {designations.map((item) => (
            <article className="timeline-item" key={item.id}>
              <div className="timeline-date">
                <strong>{new Date(item.kickoff_at).getUTCDate()}</strong>
                <span>
                  {new Intl.DateTimeFormat("fr-FR", {
                    month: "short",
                    timeZone: "Africa/Abidjan",
                  }).format(new Date(item.kickoff_at))}
                </span>
                <small>{new Date(item.kickoff_at).getUTCFullYear()}</small>
              </div>
              <div className="timeline-line" aria-hidden="true"><span /></div>
              <div className="timeline-card">
                <div className="meta-row">
                  <span className="tag">{item.competition}</span>
                  <StatusBadge status={item.status} />
                  <span className="role-pill">{REFEREE_FUNCTIONS[item.referee_role]}</span>
                </div>
                <h2>{item.home_team} – {item.away_team}</h2>
                <div className="event-facts">
                  <span><Icon name="clock" size={16} />{formatDateTime(item.kickoff_at)}</span>
                  <span><Icon name="map" size={16} />{item.venue}</span>
                </div>
                <div className="timeline-foot">
                  <span>{relativeDeadline(item.kickoff_at)}</span>
                  <Link className="text-link" href={`/arbitre/designations/${item.id}`}>
                    Ouvrir la désignation →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="Aucune rencontre à venir">
          Votre emploi du temps se remplira à mesure que la CRA publie les
          désignations.
        </EmptyState>
      )}
    </>
  );
}
