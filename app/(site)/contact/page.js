import PageIntro from "@/components/page-intro";
import Icon from "@/components/icons";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import { contactAction } from "@/app/actions/contact";
import { noticeFromSearchParams } from "@/lib/action-helpers";

export const metadata = { title: "Contact" };

export default async function ContactPage({ searchParams }) {
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);

  return (
    <>
      <PageIntro
        eyebrow="Contact"
        title="Écrire à la Commission"
        lead="Une question sur une candidature, une désignation ou l’organisation de l’arbitrage ? Utilisez ce formulaire : votre message sera enregistré et transmis aux administrateurs concernés."
      />
      <section className="section">
        <div className="container contact-grid">
          <div className="contact-form-card">
            <h2>Formulaire de contact</h2>
            <p className="form-intro">
              Les champs marqués d’un astérisque sont obligatoires. Ce formulaire
              enregistre votre message dans la plateforme ; il ne promet pas
              l’envoi d’un e-mail externe tant que ce service n’est pas
              configuré.
            </p>
            <Notice success={success} error={error} />
            <form action={contactAction} className="form-stack">
              <input type="hidden" name="_return" value="/contact" />
              <div className="field-row">
                <div className="field">
                  <label htmlFor="contact-name">Nom complet *</label>
                  <input id="contact-name" name="name" required minLength={2} maxLength={120} autoComplete="name" />
                </div>
                <div className="field">
                  <label htmlFor="contact-email">Adresse e-mail *</label>
                  <input id="contact-email" name="email" type="email" required maxLength={254} autoComplete="email" />
                </div>
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="contact-phone">Téléphone</label>
                  <input id="contact-phone" name="phone" type="tel" maxLength={30} autoComplete="tel" />
                </div>
                <div className="field">
                  <label htmlFor="contact-subject">Objet *</label>
                  <input id="contact-subject" name="subject" required minLength={3} maxLength={150} />
                </div>
              </div>
              <div className="field">
                <label htmlFor="contact-message">Message *</label>
                <textarea id="contact-message" name="message" required minLength={20} maxLength={4000} rows={7} />
                <span className="field-hint">20 à 4 000 caractères.</span>
              </div>
              <SubmitButton pendingLabel="Enregistrement…">Envoyer le message</SubmitButton>
            </form>
          </div>

          <aside className="contact-aside">
            <div className="contact-block">
              <span className="contact-icon"><Icon name="map" /></span>
              <div>
                <h3>Localisation</h3>
                <p>
                  Bingerville, Côte d’Ivoire.<br />
                  L’adresse exacte du siège de la CRA sera publiée dès sa
                  confirmation officielle.
                </p>
                <span className="provisional-tag">Adresse à confirmer</span>
              </div>
            </div>
            <div className="contact-block">
              <span className="contact-icon"><Icon name="clock" /></span>
              <div>
                <h3>Délais de réponse</h3>
                <p>
                  Les messages sont traités par les administrateurs concernés
                  dans les meilleurs délais. Aucun délai de réponse ne peut être
                  garanti tant que l’organisation interne n’est pas confirmée.
                </p>
              </div>
            </div>
            <div className="contact-block">
              <span className="contact-icon"><Icon name="shield" /></span>
              <div>
                <h3>Données personnelles</h3>
                <p>
                  Vos coordonnées sont utilisées pour traiter votre demande.
                  Elles ne sont accessibles qu’aux administrateurs habilités.
                  Consultez la page confidentialité pour en savoir plus.
                </p>
              </div>
            </div>
            <div className="map-placeholder" aria-label="Carte de localisation à venir">
              <span>Bingerville</span>
              <small>Carte et adresse officielles à venir</small>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
