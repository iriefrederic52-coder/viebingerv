"use client";

import Link from "next/link";

export default function GlobalError({ reset }) {
  return (
    <main id="contenu" className="section">
      <div className="container prose narrow">
        <p className="eyebrow">Erreur inattendue</p>
        <h1>Une erreur est survenue</h1>
        <p>
          La page n’a pas pu être affichée. Aucune donnée n’a été modifiée.
          Vous pouvez réessayer ou revenir à l’accueil.
        </p>
        <div className="button-row">
          <button className="button button-primary" type="button" onClick={() => reset()}>
            Réessayer
          </button>
          <Link className="button button-outline" href="/">
            Accueil
          </Link>
          <Link className="button button-outline" href="/contact">
            Contact
          </Link>
        </div>
      </div>
    </main>
  );
}
