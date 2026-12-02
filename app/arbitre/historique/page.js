import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import StatusBadge from "@/components/status-badge";
import EmptyState from "@/components/empty-state";
import { requireReferee } from "@/lib/auth";
import { pastDesignations } from "@/lib/referee-data";
import { formatDateTime } from "@/lib/dates";
import { REFEREE_FUNCTIONS } from "@/lib/constants";

export const metadata = { title: "Historique" };

export default async function HistoryPage() {
  const user = await requireReferee();
  const designations = await pastDesignations(user.id, 100);
  const approved = designations.filter((item) => item.score_status === "approved").length;
  const pending = designations.filter((item) => item.score_status === "pending").length;

  return (
    <>
      <DashboardTitle
        eyebrow="Historique"
        title="Mes rencontres et résultats"
        lead="Les scores restent privés jusqu’à leur validation. Seuls les résultats approuvés sont publiés par la CRA."
      />
      <div className="stat-grid">
        <div className="stat-card"><span className="stat-label">Rencontres arbitrées</span><strong>{designations.filter((item) => item.status === "confirmed").length}</strong><span className="stat-foot">Confirmations enregistrées</span></div>
        <div className="stat-card"><span className="stat-label">Scores publiés</span><strong>{approved}</strong><span className="stat-foot">Validés par la CRA</span></div>
        <div className="stat-card stat-card-accent"><span className="stat-label">En validation</span><strong>{pending}</strong><span className="stat-foot">Non visibles publiquement</span></div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Historique des désignations</h2>
          <Link className="text-link" href="/resultats">Résultats publics validés</Link>
        </div>
        {designations.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Rencontre</th>
                  <th>Fonction</th>
                  <th>Réponse</th>
                  <th>Score</th>
                  <th>Validation</th>
                </tr>
              </thead>
              <tbody>
                {designations.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Date">{formatDateTime(item.kickoff_at)}</td>
                    <td data-label="Rencontre"><Link href={`/arbitre/designations/${item.id}`}>{item.home_team} – {item.away_team}</Link><br /><small>{item.competition}</small></td>
                    <td data-label="Fonction">{REFEREE_FUNCTIONS[item.referee_role]}</td>
                    <td data-label="Réponse"><StatusBadge status={item.status} /></td>
                    <td data-label="Score">
                      {item.score_status === "approved"
                        ? `${item.home_score} – ${item.away_score}`
                        : item.score_status === "pending"
                          ? "En validation"
                          : "—"}
                    </td>
                    <td data-label="Validation">
                      {item.score_status ? <StatusBadge status={item.score_status} /> : <span className="muted">—</span>}
                      {item.score_status === "rejected" && item.review_note ? (
                        <p className="fine-print">{item.review_note}</p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Aucune rencontre passée">
            L’historique se construira après vos premières désignations et
            rencontres.
          </EmptyState>
        )}
      </section>
    </>
  );
}
