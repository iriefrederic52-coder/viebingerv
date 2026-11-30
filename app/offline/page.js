import Link from "next/link";

export const metadata = {
  title: "Hors ligne",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="offline-page">
      <div className="offline-card">
        <img
          src="/brand/cra-logo.jpeg"
          alt="Logo de la CRA de Bingerville"
          width="1224"
          height="676"
        />
        <p className="eyebrow">Connexion indisponible</p>
        <h1>Vous êtes hors ligne</h1>
        <p>
          Cette page est disponible sans connexion. Les désignations, messages
          et données personnelles ne sont jamais mis en cache : reconnectez-vous
          pour retrouver votre espace.
        </p>
        <Link className="button button-primary" href="/">
          Réessayer
        </Link>
        <small>À Nous l’Excellence</small>
      </div>
    </main>
  );
}
