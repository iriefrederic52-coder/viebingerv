"use client";

// Dernier filet de sécurité : utilisé si le layout racine lui-même échoue.
// Ce composant remplace tout le document, donc les styles globaux ne sont pas
// chargés : on garde une mise en page minimale et lisible en styles intégrés.

export default function GlobalError({ error, reset }) {
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "2rem",
          background: "#fbf7ef",
          color: "#1d1f23",
          fontFamily: "'Source Sans 3', 'Segoe UI', system-ui, sans-serif",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "36rem",
            background: "#ffffff",
            borderTop: "6px solid #c8102e",
            borderRadius: "12px",
            boxShadow: "0 10px 30px rgba(16, 17, 19, 0.09)",
            padding: "2rem",
          }}
        >
          <p
            style={{
              margin: 0,
              textTransform: "uppercase",
              letterSpacing: "0.12em",
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "#c8102e",
            }}
          >
            Erreur inattendue
          </p>
          <h1 style={{ margin: "0.4rem 0 0.8rem", fontSize: "1.7rem", lineHeight: 1.2 }}>
            Une erreur est survenue
          </h1>
          <p style={{ margin: 0, lineHeight: 1.6 }}>
            La page n’a pas pu être affichée. Aucune donnée n’a été modifiée.
            Vous pouvez réessayer ou revenir à l’accueil.
          </p>
          {error?.digest ? (
            <p style={{ margin: "0.8rem 0 0", color: "#666b74", fontSize: "0.85rem" }}>
              Référence technique : <code>{error.digest}</code>
            </p>
          ) : null}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginTop: "1.4rem" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                cursor: "pointer",
                border: "1px solid #c8102e",
                background: "#c8102e",
                color: "#ffffff",
                padding: "0.6rem 1.1rem",
                borderRadius: "6px",
                font: "inherit",
                fontWeight: 600,
              }}
            >
              Réessayer
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- global-error remplace le layout racine */}
            <a
              href="/"
              style={{
                border: "1px solid #1d1f23",
                color: "#1d1f23",
                padding: "0.6rem 1.1rem",
                borderRadius: "6px",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Accueil
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
