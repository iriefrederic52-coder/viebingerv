import Link from "next/link";
import PageIntro from "@/components/page-intro";
import EmptyState from "@/components/empty-state";
import Icon from "@/components/icons";
import { listPublishedPartners } from "@/lib/public-data";

export const metadata = { title: "Partenaires" };

export default async function PartnersPage() {
  const partners = await listPublishedPartners();
  return (
    <>
      <PageIntro
        eyebrow="Associations et partenaires"
        title="Les partenaires de l’arbitrage régional"
        lead="La CRA publiera ici la liste officielle de ses partenaires et des structures qui soutiennent l’arbitrage à Bingerville."
      />
      <section className="section">
        <div className="container">
          <div className="institution-card">
            <span className="institution-mark">FIF</span>
            <div>
              <h2>Fédération Ivoirienne de Football</h2>
              <p>
                La FIF transmet les désignations à la CRA et organise l’examen
                fédéral sur deux ans. Ce cadre institutionnel est présenté à
                titre informatif, sans logo ni partenariat commercial affiché.
              </p>
            </div>
          </div>
          {partners.length ? (
            <div className="partner-grid">
              {partners.map((partner) => (
                <article className="partner-card" key={partner.id}>
                  {partner.logo_id ? (
                    <img src={`/api/documents/${partner.logo_id}`} alt={`Logo ${partner.name}`} />
                  ) : (
                    <span className="partner-monogram">{partner.name.slice(0, 2)}</span>
                  )}
                  <h3>{partner.name}</h3>
                  {partner.description ? <p>{partner.description}</p> : null}
                  {partner.website ? (
                    <a className="text-link" href={partner.website} rel="noopener noreferrer nofollow" target="_blank">
                      Site officiel
                    </a>
                  ) : null}
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Liste des partenaires à confirmer"
              actionHref="/contact"
              actionLabel="Contacter la CRA"
            >
              Aucun partenaire officiel n’est publié pour le moment. La liste
              définitive sera ajoutée sur décision de la commission.
            </EmptyState>
          )}
          <div className="notice-panel">
            <Icon name="shield" />
            <div>
              <strong>Aucun partenariat n’est présumé</strong>
              <p>
                La présence d’une structure sur cette page requiert une
                validation officielle. La CRA ne revendique aucun partenaire
                tant que celui-ci n’a pas été confirmé.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
