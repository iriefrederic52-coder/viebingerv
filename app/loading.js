export default function Loading() {
  return (
    <main id="contenu" className="section" aria-busy="true" aria-live="polite">
      <div className="container">
        <p className="eyebrow">Chargement</p>
        <div className="panel">
          <p className="muted">Chargement de la page…</p>
        </div>
      </div>
    </main>
  );
}
