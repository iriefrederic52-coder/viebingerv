import Link from "next/link";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";

export const metadata = { title: "Page introuvable" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="contenu" className="section">
        <div className="container prose narrow">
          <p className="eyebrow">Erreur 404</p>
          <h1>Page introuvable</h1>
          <p>
            La page demandée n’existe pas ou n’est plus disponible. Vérifiez
            l’adresse ou rejoignez l’une des sections ci-dessous.
          </p>
          <div className="button-row">
            <Link className="button button-primary" href="/">
              Accueil
            </Link>
            <Link className="button button-outline" href="/actualites">
              Actualités
            </Link>
            <Link className="button button-outline" href="/contact">
              Contact
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
