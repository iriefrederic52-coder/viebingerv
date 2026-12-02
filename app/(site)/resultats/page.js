import PageIntro from "@/components/page-intro";
import EmptyState from "@/components/empty-state";
import { formatDate } from "@/lib/dates";
import { listApprovedResults } from "@/lib/public-data";

export const metadata = { title: "Résultats" };

export default async function ResultsPage() {
  const results = await listApprovedResults();
  return (
    <>
      <PageIntro
        eyebrow="Résultats"
        title="Résultats validés par la CRA"
        lead="Seuls les scores contrôlés et approuvés par un administrateur apparaissent sur cette page. Les scores en attente restent privés."
      />
      <section className="section">
        <div className="container">
          {results.length ? (
            <div className="results-list">
              {results.map((result) => (
                <article className="result-card" key={result.id}>
                  <div className="result-meta">
                    <span className="tag">{result.competition}</span>
                    <time dateTime={result.kickoff_at}>{formatDate(result.kickoff_at)}</time>
                  </div>
                  <div className="result-score">
                    <span>{result.home_team}</span>
                    <strong>{result.home_score} <small>–</small> {result.away_score}</strong>
                    <span>{result.away_team}</span>
                  </div>
                  <div className="result-foot">
                    <span>{result.venue}</span>
                    <span className="validated-mark">✓ Score validé</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Aucun résultat validé"
              actionHref="/contact"
              actionLabel="Contacter la CRA"
            >
              Les résultats seront publiés après réception du score par
              l’arbitre et validation par un administrateur. Aucun score en
              attente n’est visible publiquement.
            </EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
