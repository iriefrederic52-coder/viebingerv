import Link from "next/link";
import PageIntro from "@/components/page-intro";
import Icon from "@/components/icons";

export const metadata = { title: "Activités et services" };

const activities = [
  {
    icon: "whistle",
    title: "Gestion des désignations",
    copy: "Réception des désignations de la FIF, saisie par la CRA, publication aux arbitres et suivi des confirmations.",
    details: ["Publication à J-5", "Réponse de l’arbitre", "Rappel à J-3", "Remplacements"],
  },
  {
    icon: "shield",
    title: "Formation et progression",
    copy: "Accompagnement des arbitres dans leur formation, leur suivi technique et leur progression vers les grades supérieurs.",
    details: ["Formation initiale", "Perfectionnement", "Évaluation", "Orientation CRA"],
  },
  {
    icon: "users",
    title: "Candidatures et intégration",
    copy: "Réception des dossiers de candidature, instruction par la Commission et orientation des candidats retenus.",
    details: ["Dossier en ligne", "Suivi du statut", "Échanges avec la CRA", "Orientation"],
  },
  {
    icon: "trophy",
    title: "Suivi des rencontres",
    copy: "Transmission des scores par les arbitres après les rencontres et validation par un administrateur avant publication.",
    details: ["Saisie du score", "Contrôle administratif", "Publication des résultats validés"],
  },
  {
    icon: "calendar",
    title: "Disponibilités et emploi du temps",
    copy: "Les arbitres déclarent leurs disponibilités au plus tard à J-7 et consultent leur emploi du temps dans leur espace.",
    details: ["Calendrier personnel", "Indisponibilités motivées", "Historique"],
  },
  {
    icon: "mail",
    title: "Communication interne",
    copy: "Annonces de la commission, notifications et messagerie sécurisée avec les administrateurs concernés.",
    details: ["Annonces ciblées", "Notifications", "Messagerie"],
  },
];

export default function ActivitiesPage() {
  return (
    <>
      <PageIntro
        eyebrow="Activités et services"
        title="Ce que la CRA organise et accompagne"
        lead="Les services essentiels de la commission, regroupés dans un espace unique pour les arbitres, les candidats et les administrateurs."
      >
        <div className="intro-stat-stack">
          <div>
            <strong>J-7</strong>
            <span>Clôture des disponibilités</span>
          </div>
          <div>
            <strong>J-5</strong>
            <span>Publication des désignations</span>
          </div>
          <div>
            <strong>J-3</strong>
            <span>Rappel si réponse manquante</span>
          </div>
        </div>
      </PageIntro>

      <section className="section">
        <div className="container">
          <div className="activity-grid">
            {activities.map((activity) => (
              <article className="activity-card" key={activity.title}>
                <span className="service-icon"><Icon name={activity.icon} /></span>
                <h2>{activity.title}</h2>
                <p>{activity.copy}</p>
                <ul className="mini-list">
                  {activity.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="notice-panel">
            <Icon name="clock" />
            <div>
              <strong>Le calendrier officiel reste à confirmer</strong>
              <p>
                Les dates de formation, les compétitions et les événements
                affichés sur la plateforme sont publiés uniquement lorsqu’ils
                sont confirmés par la CRA. Aucun calendrier ne doit être
                considéré comme officiel avant sa publication.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-cream">
        <div className="container cta-split">
          <div>
            <p className="eyebrow">Arbitres</p>
            <h2>Un espace personnel pour chaque arbitre validé</h2>
            <p>
              Désignations, disponibilités, historique, annonces et messagerie :
              l’accès est réservé aux arbitres dont le compte a été validé par
              la CRA.
            </p>
          </div>
          <div>
            <p className="eyebrow">Candidats</p>
            <h2>Un dossier suivi de bout en bout</h2>
            <p>
              Créez votre compte, déposez votre candidature et suivez son statut
              : en attente, acceptée ou refusée.
            </p>
          </div>
          <div className="cta-split-actions">
            <Link className="button button-primary" href="/register">
              Créer un compte <Icon name="arrow" size={18} />
            </Link>
            <Link className="button button-outline" href="/contact">
              Poser une question
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
