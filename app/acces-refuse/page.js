import Link from "next/link";
import Logo from "@/components/logo";
import { getCurrentUser } from "@/lib/auth";
import { homeFor } from "@/lib/nav";

export const metadata = { title: "Accès refusé" };

export default async function AccessDeniedPage() {
  const user = await getCurrentUser();
  return (
    <main id="contenu" className="section">
      <div className="container prose narrow">
        <div className="auth-logo-card">
          <Logo />
        </div>
        <p className="eyebrow">Accès restreint</p>
        <h1>Accès refusé</h1>
        <p>
          Votre compte ne dispose pas des autorisations nécessaires pour ouvrir
          cette page. Les permissions sont vérifiées côté serveur : modifier
          l’adresse dans le navigateur ne donne aucun droit supplémentaire.
        </p>
        <div className="button-row">
          {user ? (
            <Link className="button button-primary" href={homeFor(user)}>
              Retour à mon espace
            </Link>
          ) : (
            <Link className="button button-primary" href="/login">
              Se connecter
            </Link>
          )}
          <Link className="button button-outline" href="/">
            Site public
          </Link>
        </div>
        <p className="fine-print">
          Si vous pensez qu’il s’agit d’une erreur, contactez la CRA depuis la
          page{" "}
          <Link href="/contact">Contact</Link>.
        </p>
      </div>
    </main>
  );
}
