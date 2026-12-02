import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import EmptyState from "@/components/empty-state";
import Icon from "@/components/icons";
import StatusBadge from "@/components/status-badge";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listAdminMatches } from "@/lib/admin-data";
import { saveMatchAction } from "@/app/actions/admin";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Désignations" };

const FILTERS = [
  { key: "", label: "Toutes" },
  { key: "draft", label: "Brouillons" },
  { key: "published", label: "Publiées" },
  { key: "cancelled", label: "Annulées" },
];

export default async function AdminDesignationsPage({ searchParams }) {
  const user = await requireAdmin("designations:read");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const status = FILTERS.some((item) => item.key === params.statut)
    ? params.statut
    : "";
  const matches = await listAdminMatches(status || null);
  const writable = can(user, "designations:write");

  return (
    <>
      <DashboardTitle
        eyebrow="Désignations"
        title="Rencontres et désignations"
        lead="La FIF transmet les désignations à la CRA. Un administrateur saisit la rencontre, affecte les arbitres, publie puis suit les réponses."
      />
      <Notice success={success} error={error} />

      <div className="admin-filters">
        {FILTERS.map((filter) => (
          <Link
            key={filter.key || "all"}
            className={status === filter.key ? "is-active" : ""}
            href={filter.key ? `/admin/designations?statut=${filter.key}` : "/admin/designations"}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {writable ? (
        <details className="inline-details">
          <summary>+ Créer une rencontre et sa désignation</summary>
          <div className="details-body">
            <p className="fine-print">
              La rencontre est créée en brouillon. Ajoutez ensuite les arbitres
              sur la fiche de la rencontre, puis publiez la désignation pour
              notifier les arbitres.
            </p>
            <form action={saveMatchAction} className="admin-form">
              <input type="hidden" name="_csrf" value={user.csrf_token} />
              <input type="hidden" name="_return" value="/admin/designations" />
              <div className="field-row">
                <div className="field">
                  <label htmlFor="match-competition">Compétition *</label>
                  <input
                    id="match-competition"
                    name="competition"
                    required
                    minLength={2}
                    maxLength={120}
                    placeholder="Championnat régional"
                  />
                </div>
                <div className="field">
                  <label htmlFor="match-date">Date et heure (Abidjan) *</label>
                  <input
                    id="match-date"
                    name="kickoff_at"
                    type="datetime-local"
                    required
                  />
                </div>
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="match-home">Équipe recevante *</label>
                  <input id="match-home" name="home_team" required minLength={2} maxLength={120} />
                </div>
                <div className="field">
                  <label htmlFor="match-away">Équipe visiteuse *</label>
                  <input id="match-away" name="away_team" required minLength={2} maxLength={120} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="match-venue">Lieu *</label>
                <input id="match-venue" name="venue" required minLength={2} maxLength={160} />
              </div>
              <div className="field">
                <label htmlFor="match-notes">Consignes aux arbitres</label>
                <textarea id="match-notes" name="notes" maxLength={2000} rows={3} />
              </div>
              <SubmitButton pendingLabel="Création…">Créer la rencontre</SubmitButton>
            </form>
          </div>
        </details>
      ) : null}

      <section className="panel">
        <div className="panel-head">
          <h2>Rencontres</h2>
          <span className="badge badge-neutral">{matches.length}</span>
        </div>
        {matches.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Rencontre</th>
                  <th>Compétition</th>
                  <th>Arbitres</th>
                  <th>Statut</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((match) => (
                  <tr key={match.id}>
                    <td data-label="Date">{formatDateTime(match.kickoff_at)}</td>
                    <td data-label="Rencontre">
                      <strong>
                        {match.home_team} – {match.away_team}
                      </strong>
                      <br />
                      <small>{match.venue}</small>
                    </td>
                    <td data-label="Compétition">{match.competition}</td>
                    <td data-label="Arbitres">
                      {match.designation_count}
                      {match.pending_count ? (
                        <small> · {match.pending_count} sans réponse</small>
                      ) : null}
                    </td>
                    <td data-label="Statut">
                      <StatusBadge status={match.status} />
                    </td>
                    <td data-label="Action">
                      <Link
                        className="button button-outline button-small"
                        href={`/admin/designations/${match.id}`}
                      >
                        Ouvrir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Aucune rencontre"
            actionHref={writable ? "/admin/designations" : undefined}
          >
            Aucune rencontre ne correspond à ce filtre. Les désignations
            transmises par la FIF pourront être saisies ici.
          </EmptyState>
        )}
      </section>

      <div className="rules-panel">
        <h2>Rappel du circuit</h2>
        <ul>
          <li>Brouillon : la rencontre et les arbitres peuvent encore être modifiés.</li>
          <li>Publication : chaque arbitre désigné reçoit une notification interne.</li>
          <li>Indisponibilité ordinaire : jusqu’à 48 h avant le match.</li>
          <li>Après 48 h : seule une urgence motivée peut être signalée.</li>
          <li>Un remplacement est enregistré comme une nouvelle désignation liée à la précédente.</li>
        </ul>
      </div>

      <p className="fine-print">
        <Icon name="shield" size={14} /> Les indisponibilités tardives et les
        urgences sont visibles uniquement dans l’administration des désignations.
        Aucun envoi externe (e-mail ou SMS) n’est simulé : les notifications
        affichées sont internes à la plateforme.
      </p>
    </>
  );
}
