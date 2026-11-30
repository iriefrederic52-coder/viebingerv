import PageIntro from "@/components/page-intro";

export const metadata = { title: "Confidentialité" };

export default function PrivacyPage() {
  return (
    <>
      <PageIntro
        eyebrow="Données personnelles"
        title="Politique de confidentialité"
        lead="Cette page explique quelles données la plateforme conserve, pourquoi, qui peut y accéder et comment exercer vos droits."
      />
      <section className="section">
        <div className="container prose narrow">
          <h2>Responsable du traitement</h2>
          <p>
            La Commission Régionale des Arbitres de Bingerville est responsable
            des données enregistrées sur cette plateforme. Les coordonnées
            officielles de contact et, le cas échéant, le nom du délégué à la
            protection des données seront ajoutés dès leur confirmation.
          </p>

          <h2>Données collectées</h2>
          <ul className="check-list">
            <li>Identité et coordonnées : nom, prénom, adresse e-mail, téléphone.</li>
            <li>Compte : mot de passe chiffré, rôle, statut de validation.</li>
            <li>Candidature : motivation, expérience et document joint.</li>
            <li>Activité arbitre : disponibilités, désignations, réponses, scores proposés.</li>
            <li>Messages internes et messages envoyés depuis le formulaire de contact.</li>
            <li>Journaux techniques et actions administratives importantes.</li>
          </ul>

          <h2>Finalités</h2>
          <p>
            Les données servent à gérer les comptes, instruire les candidatures,
            organiser et suivre les désignations, permettre les échanges avec
            les administrateurs, valider les scores et assurer la sécurité de la
            plateforme.
          </p>

          <h2>Accès et confidentialité</h2>
          <p>
            Un arbitre n’accède qu’à ses propres données. Un candidat n’accède
            qu’à son dossier et à ses messages. Les informations sensibles,
            notamment les indisponibilités tardives et les urgences, ne sont
            visibles que par les administrateurs concernés. Les permissions sont
            contrôlées côté serveur.
          </p>

          <h2>Conservation</h2>
          <p>
            Les durées de conservation doivent être fixées par la CRA en
            fonction de ses obligations. En l’absence de règle officielle
            communiquée, la plateforme ne supprime pas automatiquement les
            dossiers clos. Cette politique devra être complétée avant une mise
            en production institutionnelle.
          </p>

          <h2>Cookies et stockage local</h2>
          <p>
            La plateforme utilise un cookie de session strictement nécessaire à
            l’authentification. Aucun cookie publicitaire ni outil de suivi
            analytique n’est intégré. Le service worker met en cache uniquement
            des ressources publiques et la page hors ligne ; il ne met pas en
            cache les pages privées ou les réponses authentifiées.
          </p>

          <h2>Vos droits</h2>
          <p>
            Vous pouvez demander l’accès, la rectification ou la suppression de
            vos données, ainsi que la limitation de leur traitement, en
            adressant une demande à la CRA via le formulaire de contact. Une
            pièce d’identité pourra être demandée pour vérifier l’identité du
            demandeur.
          </p>

          <div className="provisional-tag">
            Mentions légales et durées de conservation à valider par la CRA
          </div>
        </div>
      </section>
    </>
  );
}
