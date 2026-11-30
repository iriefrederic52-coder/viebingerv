"use client";

import Link from "next/link";
import { useEffect } from "react";

const CHUNK_ERROR =
  /ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module|Importing a module script failed|Failed to fetch/i;

export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    const message = `${error?.name || ""} ${error?.message || ""}`;
    if (!CHUNK_ERROR.test(message)) return;
    // Après une mise à jour, un fichier compilé peut avoir changé de nom.
    // Un seul rechargement complet suffit à récupérer la nouvelle version.
    try {
      if (sessionStorage.getItem("cra-chunk-reload") === "1") return;
      sessionStorage.setItem("cra-chunk-reload", "1");
    } catch {
      // Stockage indisponible : on recharge sans mémoriser.
    }
    window.location.reload();
  }, [error]);

  return (
    <main id="contenu" className="section">
      <div className="container prose narrow">
        <p className="eyebrow">Erreur inattendue</p>
        <h1>Une erreur est survenue</h1>
        <p>
          La page n’a pas pu être affichée. Aucune donnée n’a été modifiée.
          Vous pouvez réessayer ou revenir à l’accueil.
        </p>
        {error?.digest ? (
          <p className="muted">
            Référence technique : <code>{error.digest}</code>
          </p>
        ) : null}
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
