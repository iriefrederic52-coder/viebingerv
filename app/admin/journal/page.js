import DashboardTitle from "@/components/dashboard-title";
import EmptyState from "@/components/empty-state";
import { requireAdmin } from "@/lib/auth";
import { listAudit } from "@/lib/audit";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Journal" };

const ACTION_LABELS = {
  "account.create": "Création de compte",
  "account.logout": "Déconnexion",
  "account.password_change": "Changement de mot de passe",
  "admin.role_update": "Attribution d’un rôle administratif",
  "announcement.create": "Création d’annonce",
  "announcement.notify": "Diffusion d’annonce",
  "announcement.update": "Mise à jour d’annonce",
  "application.accepted": "Candidature acceptée",
  "application.pending": "Candidature remise en instruction",
  "application.rejected": "Candidature refusée",
  "availability.delete": "Suppression de disponibilité",
  "availability.save": "Enregistrement de disponibilité",
  "contact.status": "Traitement d’un message de contact",
  "conversation.close": "Clôture de conversation",
  "conversation.create": "Ouverture de conversation",
  "conversation.reply": "Réponse administrative",
  "designation.confirm": "Désignation confirmée",
  "designation.create": "Ajout d’une désignation",
  "designation.remove": "Retrait d’une désignation",
  "designation.replace": "Remplacement d’un arbitre",
  "designation.unavailable": "Indisponibilité signalée",
  "designation.urgent_unavailable": "Urgence signalée",
  "event.create": "Création d’événement",
  "event.delete": "Suppression d’événement",
  "event.status": "Statut d’événement",
  "event.update": "Mise à jour d’événement",
  "gallery.create": "Ajout de photo",
  "gallery.delete": "Suppression de photo",
  "gallery.status": "Statut de photo",
  "gallery.update": "Mise à jour de photo",
  "match.cancel": "Annulation de rencontre",
  "match.create": "Création de rencontre",
  "match.publish": "Publication de désignation",
  "match.update": "Mise à jour de rencontre",
  "member.update": "Mise à jour d’un compte",
  "news.create": "Création d’actualité",
  "news.delete": "Suppression d’actualité",
  "news.status": "Statut d’actualité",
  "news.update": "Mise à jour d’actualité",
  "partner.create": "Création de partenaire",
  "partner.delete": "Suppression de partenaire",
  "partner.status": "Statut de partenaire",
  "partner.update": "Mise à jour de partenaire",
  "profile.update": "Mise à jour de profil",
  "score.approve": "Score approuvé",
  "score.reject": "Score refusé",
  "score.submit": "Score transmis",
};

function parseDetails(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export default async function AdminAuditPage() {
  await requireAdmin("audit:read");
  const entries = await listAudit(300);

  return (
    <>
      <DashboardTitle
        eyebrow="Journal"
        title="Journal administratif"
        lead="Traçabilité des actions importantes : auteur, action, date et objet concerné. Ce journal est réservé au super-administrateur."
      />

      {entries.length ? (
        <section className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Auteur</th>
                  <th>Action</th>
                  <th>Objet</th>
                  <th>Détails</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const details = parseDetails(entry.details);
                  return (
                    <tr key={entry.id}>
                      <td data-label="Date">{formatDateTime(entry.created_at)}</td>
                      <td data-label="Auteur">
                        {entry.first_name
                          ? `${entry.first_name} ${entry.last_name}`
                          : "Système / compte supprimé"}
                        {entry.email ? (
                          <>
                            <br />
                            <small>{entry.email}</small>
                          </>
                        ) : null}
                      </td>
                      <td data-label="Action">
                        {ACTION_LABELS[entry.action] || entry.action}
                        <br />
                        <small>{entry.action}</small>
                      </td>
                      <td data-label="Objet">
                        {entry.object_type}
                        {entry.object_id ? (
                          <>
                            <br />
                            <small>{entry.object_id}</small>
                          </>
                        ) : null}
                      </td>
                      <td data-label="Détails">
                        {details ? (
                          <small className="fine-print">
                            {Object.entries(details)
                              .map(([key, value]) => `${key} : ${String(value)}`)
                              .join(" · ")}
                          </small>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <EmptyState title="Journal vide">
          Les actions administratives importantes seront consignées ici avec
          leur auteur et leur date.
        </EmptyState>
      )}
    </>
  );
}
