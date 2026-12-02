import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import StatusBadge from "@/components/status-badge";
import Icon from "@/components/icons";
import { requireReferee } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { upcomingDesignations, refereeUnread } from "@/lib/referee-data";
import { formatDateTime, relativeDeadline } from "@/lib/dates";
import { GRADES, REFEREE_FUNCTIONS } from "@/lib/constants";

export const metadata = { title: "Espace arbitre" };

export default async function RefereeDashboard() {
  const user = await requireReferee();
  const designations = await upcomingDesignations(user.id, 5);
  const unread = await refereeUnread(user.id);
  const announcements = await getDb()
    .prepare(
      `SELECT * FROM announcements
       WHERE status = 'published' AND audience IN ('all', 'referees')
       ORDER BY published_at DESC LIMIT 3`,
    )
    .all();
  const pending = designations.filter((item) => item.status === "pending");
  const next = designations[0];

  return (
    <>
      <DashboardTitle
        eyebrow="Espace arbitre"
        title={`Bonjour ${user.first_name}`}
        lead="Vos désignations, disponibilités et échanges avec la commission, au même endroit."
        actions={<Link className="button button-primary button-small" href="/arbitre/designations">Voir les désignations</Link>}
      />

      {pending.length ? (
        <div className="action-banner">
          <Icon name="alert" />
          <div>
            <strong>{pending.length} désignation{pending.length > 1 ? "s" : ""} en attente de réponse</strong>
            <p>
              Confirmez votre participation ou signalez votre indisponibilité.
              Un rappel est prévu à J-3 si aucune réponse n’est enregistrée.
            </p>
          </div>
          <Link className="button button-dark button-small" href="/arbitre/designations">Répondre</Link>
        </div>
      ) : null}

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Prochaine désignation</span>
          <strong>{next ? next.competition : "Aucune"}</strong>
          <span className="stat-foot">{next ? formatDateTime(next.kickoff_at) : "Aucune désignation publiée à venir"}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">En attente de réponse</span>
          <strong>{pending.length}</strong>
          <Link className="stat-link" href="/arbitre/designations">Traiter les demandes</Link>
        </div>
        <div className="stat-card stat-card-accent">
          <span className="stat-label">Messages non lus</span>
          <strong>{unread.messages}</strong>
          <Link className="stat-link" href="/messages">Ouvrir la messagerie</Link>
        </div>
      </div>

      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-head">
            <h2>Prochaines désignations</h2>
            <Link className="text-link" href="/arbitre/designations">Tout voir</Link>
          </div>
          {designations.length ? (
            <div className="assignment-list">
              {designations.map((item) => (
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
                    </div>
                    <strong>{item.home_team} – {item.away_team}</strong>
                    <span>{formatDateTime(item.kickoff_at)} · {item.venue}</span>
                  </div>
                  <div className="assignment-side">
                    <span className="role-pill">{REFEREE_FUNCTIONS[item.referee_role]}</span>
                    <small>{relativeDeadline(item.kickoff_at)}</small>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="muted">Aucune désignation publiée pour le moment.</p>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Mon profil arbitre</h2>
            <Link className="text-link" href="/arbitre/profil">Modifier</Link>
          </div>
          <dl className="detail-list">
            <div><dt>Fonction</dt><dd>{user.referee_function ? REFEREE_FUNCTIONS[user.referee_function] : "À attribuer par la CRA"}</dd></div>
            <div><dt>Grade</dt><dd>{user.grade ? GRADES[user.grade].label : "À attribuer par la CRA"}</dd></div>
            <div><dt>Statut</dt><dd><StatusBadge status={user.membership_status} /></dd></div>
          </dl>
          <div className="grade-note">
            <Icon name="shield" size={18} />
            <p>La fonction et le grade sont attribués et modifiés uniquement par la CRA.</p>
          </div>
        </section>
      </div>

      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-head">
            <h2>Annonces internes</h2>
            <Link className="text-link" href="/annonces">Tout voir</Link>
          </div>
          {announcements.length ? (
            <div className="mini-announcements">
              {announcements.map((item) => (
                <article key={item.id}>
                  <strong>{item.title}</strong>
                  <span>{formatDateTime(item.published_at)}</span>
                </article>
              ))}
            </div>
          ) : (
            <p className="muted">Aucune annonce publiée.</p>
          )}
        </section>
        <section className="panel panel-accent">
          <h2>Déclarer mes disponibilités</h2>
          <p>
            Les disponibilités sont indicatives et ne valent pas confirmation
            d’une désignation. Elles doivent être déclarées au plus tard à J-7.
          </p>
          <Link className="button button-dark button-small" href="/arbitre/disponibilites">Mettre à jour</Link>
        </section>
      </div>
    </>
  );
}
