import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import StatusBadge from "@/components/status-badge";
import Icon from "@/components/icons";
import { requireCandidate } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";
import { APPLICATION_STATUS } from "@/lib/constants";

export const metadata = { title: "Mon espace candidat" };

export default async function CandidateDashboard() {
  const user = await requireCandidate();
  const db = getDb();
  const application = await db
    .prepare("SELECT * FROM applications WHERE user_id = ?")
    .get(user.id);
  const unreadMessages = await db
    .prepare(
      `SELECT COUNT(*) AS count FROM messages m
       JOIN conversations c ON c.id = m.conversation_id
       WHERE c.user_id = ? AND m.sender_id <> ? AND m.read_by_user_at IS NULL`,
    )
    .get(user.id, user.id);
  const announcements = await db
    .prepare(
      `SELECT * FROM announcements
       WHERE status = 'published' AND audience IN ('all', 'candidates')
       ORDER BY published_at DESC LIMIT 3`,
    )
    .all();

  return (
    <>
      <DashboardTitle
        eyebrow="Espace candidat"
        title={`Bonjour ${user.first_name}`}
        lead="Suivez votre candidature et échangez avec la Commission Régionale des Arbitres."
        actions={<Link className="button button-primary button-small" href="/candidat/dossier">{application ? "Voir mon dossier" : "Déposer ma candidature"}</Link>}
      />

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Dossier</span>
          <strong>{application ? APPLICATION_STATUS[application.status] : "Non déposé"}</strong>
          <span className="stat-foot">{application ? `Mis à jour le ${formatDateTime(application.updated_at)}` : "Aucune candidature enregistrée"}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Messages non lus</span>
          <strong>{unreadMessages?.count || 0}</strong>
          <Link className="stat-link" href="/messages">Ouvrir la messagerie</Link>
        </div>
        <div className="stat-card stat-card-accent">
          <span className="stat-label">Prochaine étape</span>
          <strong>{!application ? "Déposer le dossier" : application.status === "pending" ? "Instruction par la CRA" : application.status === "accepted" ? "Orientation" : "Prendre contact"}</strong>
          <span className="stat-foot">
            {!application
              ? "Renseignez votre motivation et joignez un document."
              : application.status === "pending"
                ? "La Commission examine votre candidature."
                : application.status === "accepted"
                  ? "La CRA vous indiquera la suite du parcours."
                  : "Vous pouvez contacter l’administration pour comprendre la décision."}
          </span>
        </div>
      </div>

      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-head">
            <h2>Mon dossier</h2>
            {application ? <StatusBadge status={application.status} /> : null}
          </div>
          {application ? (
            <>
              <p className="pre-line">{application.motivation}</p>
              {application.review_note ? (
                <div className="review-note">
                  <strong>Note de la commission</strong>
                  <p>{application.review_note}</p>
                </div>
              ) : null}
              <Link className="text-link" href="/candidat/dossier">Consulter le dossier complet →</Link>
            </>
          ) : (
            <div className="inline-empty">
              <Icon name="file" />
              <div>
                <strong>Vous n’avez pas encore déposé de candidature</strong>
                <p>Créez votre dossier pour que la CRA puisse l’examiner.</p>
                <Link className="button button-primary button-small" href="/candidat/dossier">Commencer</Link>
              </div>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Annonces</h2>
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
            <p className="muted">Aucune annonce publiée pour le moment.</p>
          )}
        </section>
      </div>

      <section className="panel help-panel">
        <div>
          <h2>Une question sur votre candidature ?</h2>
          <p>
            La messagerie vous permet d’échanger avec les administrateurs
            concernés. Ne transmettez pas de documents sensibles en dehors du
            dépôt prévu dans votre dossier.
          </p>
        </div>
        <Link className="button button-outline" href="/messages">Contacter la CRA</Link>
      </section>
    </>
  );
}
