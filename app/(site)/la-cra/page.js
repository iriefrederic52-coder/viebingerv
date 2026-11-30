import Link from "next/link";
import PageIntro from "@/components/page-intro";
import Icon from "@/components/icons";
import { GRADES } from "@/lib/constants";

export const metadata = { title: "La CRA" };

export default function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="Institution"
        title="La Commission Régionale des Arbitres de Bingerville"
        lead="Une instance régionale dédiée à l’organisation, à la formation et à l’accompagnement des arbitres de football à Bingerville et dans sa région."
      >
        <div className="intro-fact-card">
          <img
            src="/brand/cra-logo.jpeg"
            alt="Logo de la CRA de Bingerville"
            width="1224"
            height="676"
          />
          <p>« À Nous l’Excellence »</p>
          <span>Identité officielle de la commission</span>
        </div>
      </PageIntro>

      <section className="section">
        <div className="container content-grid">
          <article className="prose">
            <p className="eyebrow">Présentation</p>
            <h2>Une commission régionale au service de l’arbitrage</h2>
            <p>
              La Commission Régionale des Arbitres de Bingerville contribue à
              l’organisation de l’arbitrage régional. Elle accompagne les
              arbitres dans leur pratique, veille au respect des procédures et
              assure la liaison avec les instances du football ivoirien.
            </p>
            <p>
              La Commission reçoit les désignations transmises par la
              Fédération Ivoirienne de Football (FIF), les publie sur cette
              plateforme et suit les réponses des arbitres jusqu’à la
              confirmation de leur participation.
            </p>

            <h2>Nos missions</h2>
            <ul className="check-list">
              <li>Organiser et suivre les désignations régionales.</li>
              <li>Accompagner la formation et la progression des arbitres.</li>
              <li>Instruire les candidatures et orienter les nouveaux arbitres.</li>
              <li>Veiller à la traçabilité des décisions et des échanges.</li>
              <li>Garantir la confidentialité des données personnelles.</li>
            </ul>

            <h2>Fonctions et grades</h2>
            <p>
              La fonction d’arbitrage et le grade sont deux notions distinctes.
              Un arbitre central et un arbitre assistant utilisent le même
              espace arbitre : il n’existe pas de niveau d’autorisation
              différent entre ces deux fonctions.
            </p>
            <div className="info-panel">
              <Icon name="shield" />
              <div>
                <strong>La fonction est attribuée par la CRA</strong>
                <p>
                  Elle est choisie lors de l’inscription à la formation ou lors
                  de l’orientation par la Commission. Un utilisateur ne peut pas
                  s’attribuer lui-même une fonction officielle. La FIF doit
                  confirmer le moment exact de ce choix.
                </p>
              </div>
            </div>
            <div className="grade-grid">
              {Object.entries(GRADES).map(([key, grade]) => (
                <div className="grade-card" key={key}>
                  <span className="grade-name">{grade.label}</span>
                  <strong>{grade.threshold}</strong>
                  <p>{grade.detail}</p>
                </div>
              ))}
            </div>
            <p className="fine-print">
              Les seuils indiqués sont ceux communiqués pour les grades
              Régional et Ligue. Aucun seuil chiffré n’est fourni pour le grade
              Fédéral : la plateforme n’en invente pas.
            </p>

            <h2>Gouvernance</h2>
            <p>
              La plateforme distingue quatre fonctions d’administration :
              super-administrateur, responsable des désignations, responsable
              de la communication et responsable des membres. Les noms, textes
              officiels et organigramme seront publiés après validation par la
              CRA.
            </p>
            <div className="provisional-tag">
              Informations institutionnelles à compléter par la CRA
            </div>
          </article>

          <aside className="side-stack">
            <div className="side-card">
              <h3>Cadre institutionnel</h3>
              <p>
                La FIF transmet les désignations à la CRA et organise l’examen
                fédéral sur deux ans. La CRA assure la publication et le suivi
                opérationnel des désignations régionales.
              </p>
            </div>
            <div className="side-card side-card-accent">
              <h3>Une question ?</h3>
              <p>
                Pour toute demande officielle, utilisez le formulaire de
                contact. Les coordonnées définitives seront publiées dès leur
                confirmation.
              </p>
              <Link className="button button-dark button-small" href="/contact">
                Contacter la CRA
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
