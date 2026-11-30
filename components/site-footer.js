import Link from "next/link";
import Logo from "@/components/logo";
import { PUBLIC_NAV, SITE } from "@/lib/constants";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="footer-logo-card">
            <Logo />
          </div>
          <p className="footer-slogan">{SITE.slogan}</p>
          <p>
            La Commission Régionale des Arbitres de Bingerville œuvre au
            développement, à la formation et à l’accompagnement des arbitres de
            la région.
          </p>
        </div>
        <div>
          <h2 className="footer-title">Institution</h2>
          <nav className="footer-links" aria-label="Liens institutionnels">
            <Link href="/la-cra">Présentation de la CRA</Link>
            <Link href="/activites">Activités et services</Link>
            <Link href="/actualites">Actualités</Link>
            <Link href="/evenements">Événements</Link>
          </nav>
        </div>
        <div>
          <h2 className="footer-title">Espaces</h2>
          <nav className="footer-links" aria-label="Liens des espaces">
            <Link href="/login">Connexion</Link>
            <Link href="/register">Créer un compte candidat</Link>
            <Link href="/register">Créer un compte arbitre</Link>
            <Link href="/resultats">Résultats validés</Link>
          </nav>
        </div>
        <div>
          <h2 className="footer-title">Contact</h2>
          <p className="footer-contact-copy">
            Les coordonnées officielles du siège et des responsables seront
            publiées dès leur confirmation par la CRA.
          </p>
          <Link className="footer-contact-link" href="/contact">
            Écrire à la CRA →
          </Link>
          <p className="footer-note">
            Les informations de contact affichées sur cette plateforme sont
            provisoires tant qu’elles n’ont pas été validées par la Commission.
          </p>
        </div>
      </div>
      <div className="container footer-bottom">
        <p>© {new Date().getFullYear()} {SITE.shortName}. Tous droits réservés.</p>
        <nav aria-label="Liens légaux">
          {PUBLIC_NAV.slice(0, 4).map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
          <Link href="/confidentialite">Confidentialité</Link>
        </nav>
      </div>
    </footer>
  );
}
