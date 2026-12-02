import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import StatusBadge from "@/components/status-badge";
import EmptyState from "@/components/empty-state";
import { requireReferee } from "@/lib/auth";
import { pastDesignations, upcomingDesignations } from "@/lib/referee-data";
import { formatDateTime, relativeDeadline } from "@/lib/dates";
import { REFEREE_FUNCTIONS } from "@/lib/constants";

export const metadata = { title: "Mes désignations" };

export default async function RefereeDesignationsPage() {
  const user = await requireReferee();
  const upcoming = await upcomingDesignations(user.id);
  const past = await pastDesignations(user.id, 20);

  return (
    <>
      <DashboardTitle
        eyebrow="Désignations"
        title="Mes désignations"
        lead="Répondez aux désignations publiées. La confirmation ou l’indisponibilité est enregistrée dans votre profil."
      />
      <section className="panel">
        <div className="panel-head">
          <h2>À venir</h2>
          <span className="badge badge-neutral">{upcoming.length}</span>
        </div>
        {upcoming.length ? (
          <div className="assignment-list">
            {upcoming.map((item) => (
              <Link className="assignment-row" href={`/arbitre/designations/${item.id}`} key={item.id}>
                <div className="assignment-date">
                  <strong>{new Date(item.kickoff_at).getUTCDate()}</strong>
                  <span>
                    {new Intl.DateTimeFormat("fr-FR", {
                      month: "short",
                      timeZone: "Africa/Abidjan",
                    }).format(new Date(item.kickoff_at))}
                  </span>
                </div>
                <div className="assignment-main">
                  <div className="meta-row">
                    <span className="tag">{item.competition}</span>
                    <StatusBadge status={item.status} />
                    {item.score_status ? <span className="badge badge-neutral">Score {item.score_status === "pending" ? "à valider" : item.score_status}</span> : null}
                  </div>
                  <strong>{item.home_team} – {item.away_team}</strong>
                  <span>{formatDateTime(item.kickoff_at)} · {item.venue}</span>
                </div>
                <div className="assignment-side">
                  <span className="role-pill">{REFEREE_FUNCTIONS[item.referee_role]}</span>
                  <small>{relativeDeadline(item.kickoff_at)}</small>
                  <span className="text-link">Ouvrir →</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState title="Aucune désignation à venir">
            Les désignations publiées par la CRA apparaîtront ici. Vous recevrez
            également une notification à leur publication.
          </EmptyState>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Désignations passées</h2>
          <Link className="text-link" href="/arbitre/historique">Voir l’historique complet</Link>
        </div>
        {past.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Rencontre</th>
                  <th>Fonction</th>
                  <th>Réponse</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {past.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Date">{formatDateTime(item.kickoff_at)}</td>
                    <td data-label="Rencontre">
                      <Link href={`/arbitre/designations/${item.id}`}>{item.home_team} – {item.away_team}</Link>
                    </td>
                    <td data-label="Fonction">{REFEREE_FUNCTIONS[item.referee_role]}</td>
                    <td data-label="Réponse"><StatusBadge status={item.status} /></td>
                    <td data-label="Score">
                      {item.score_status === "approved"
                        ? `${item.home_score}–${item.away_score}`
                        : item.score_status === "pending"
                          ? "En validation"
                          : item.score_status === "rejected"
                            ? "Refusé"
                            : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">Aucune désignation passée enregistrée.</p>
        )}
      </section>
    </>
  );
}
