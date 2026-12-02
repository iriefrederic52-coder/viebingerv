import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import EmptyState from "@/components/empty-state";
import Icon from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import {
  adminStats,
  listAdminApplications,
  listAdminScores,
} from "@/lib/admin-data";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Administration" };

export default async function AdminDashboard({ searchParams }) {
  const user = await requireAdmin();
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const stats = await adminStats();
  const applications = (await listAdminApplications("pending")).slice(0, 4);
  const scores = (await listAdminScores("pending")).slice(0, 4);

  const cards = [
    {
      label: "Candidatures à instruire",
      value: stats.pendingApplications,
      href: "/admin/candidatures?statut=pending",
      permission: "applications:read",
      foot: "Dossiers en attente de décision",
    },
    {
      label: "Comptes arbitres à valider",
      value: stats.pendingReferees,
      href: "/admin/membres?role=referee&statut=pending",
      permission: "members:read",
      foot: "Fonction et grade à attribuer par la CRA",
    },
    {
      label: "Scores à valider",
      value: stats.pendingScores,
      href: "/admin/scores?statut=pending",
      permission: "scores:read",
      foot: "Non visibles publiquement avant validation",
    },
    {
      label: "Rencontres en brouillon",
      value: stats.draftMatches,
      href: "/admin/designations?statut=draft",
      permission: "designations:read",
      foot: "À compléter puis publier",
    },
    {
      label: "Messages de contact",
      value: stats.newContacts,
      href: "/admin/contact?statut=new",
      permission: "contact:read",
      foot: "Demandes non lues",
    },
    {
      label: "Conversations ouvertes",
      value: stats.openConversations,
      href: "/admin/messages",
      permission: "messages:read",
      foot: "Échanges avec les comptes",
    },
  ].filter((card) => can(user, card.permission));

  return (
    <>
      <DashboardTitle
        eyebrow="Administration"
        title={`Bonjour ${user.first_name}`}
        lead="Pilotage des désignations, des candidatures, des comptes et de la communication de la CRA."
      />
      <Notice success={success} error={error} />

      <div className="button-row">
        {can(user, "designations:write") ? (
          <Link className="button button-primary button-small" href="/admin/designations">
            <Icon name="whistle" size={17} /> Gérer les désignations
          </Link>
        ) : null}
        {can(user, "applications:read") ? (
          <Link className="button button-outline button-small" href="/admin/candidatures">
            Candidatures
          </Link>
        ) : null}
        {can(user, "publications:write") ? (
          <Link className="button button-outline button-small" href="/admin/publications">
            Publier une information
          </Link>
        ) : null}
      </div>

      <div className="stat-grid">
        {cards.map((card) => (
          <Link className="stat-card" href={card.href} key={card.label}>
            <span className="stat-label">{card.label}</span>
            <strong>{card.value}</strong>
            <span className="stat-foot">{card.foot}</span>
          </Link>
        ))}
      </div>

      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-head">
            <h2>Candidatures récentes</h2>
            {can(user, "applications:read") ? (
              <Link className="text-link" href="/admin/candidatures">
                Tout voir
              </Link>
            ) : null}
          </div>
          {applications.length ? (
            <div className="data-row-wrap">
              {applications.map((application) => (
                <div className="data-row" key={application.id}>
                  <div className="data-row-main">
                    <strong>
                      {application.first_name} {application.last_name}
                    </strong>
                    <span>
                      Déposée le {formatDateTime(application.created_at)} ·{" "}
                      {application.email}
                    </span>
                  </div>
                  <div className="data-row-actions">
                    <span className="badge badge-pending">En attente</span>
                    <Link
                      className="button button-outline button-small"
                      href="/admin/candidatures?statut=pending"
                    >
                      Instruire
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Aucune candidature en attente">
              Les nouveaux dossiers déposés par les candidats apparaîtront ici.
            </EmptyState>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Scores à valider</h2>
            {can(user, "scores:read") ? (
              <Link className="text-link" href="/admin/scores">
                Tout voir
              </Link>
            ) : null}
          </div>
          {scores.length ? (
            <div>
              {scores.map((score) => (
                <div className="data-row" key={score.id}>
                  <div className="data-row-main">
                    <strong>
                      {score.home_team} – {score.away_team}
                    </strong>
                    <span>
                      {score.competition} · soumis par {score.first_name}{" "}
                      {score.last_name}
                    </span>
                  </div>
                  <div className="data-row-actions">
                    <span className="score-cell">
                      {score.home_score} – {score.away_score}
                    </span>
                    {can(user, "scores:review") ? (
                      <Link
                        className="button button-outline button-small"
                        href="/admin/scores?statut=pending"
                      >
                        Contrôler
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Aucun score en attente">
              Les scores transmis par les arbitres centraux apparaîtront ici
              avant publication.
            </EmptyState>
          )}
        </section>
      </div>

      <section className="panel">
        <h2>Principes de fonctionnement</h2>
        <div className="admin-grid">
          <div>
            <p className="fine-print">
              Les permissions sont contrôlées côté serveur à chaque opération.
              Chaque rôle administratif ne voit et ne modifie que les domaines
              qui lui sont attribués : désignations, communication, membres ou
              super-administration.
            </p>
          </div>
          <div>
            <p className="fine-print">
              Les scores restent privés jusqu’à validation. Les indisponibilités
              tardives et urgentes ne sont visibles que dans cet espace
              administratif restreint. Toute action importante est consignée
              dans le journal.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
