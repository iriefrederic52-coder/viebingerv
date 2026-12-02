import PageIntro from "@/components/page-intro";
import EmptyState from "@/components/empty-state";
import { listPublishedGallery } from "@/lib/public-data";

export const metadata = { title: "Galerie" };

export default async function GalleryPage() {
  const items = await listPublishedGallery();
  return (
    <>
      <PageIntro
        eyebrow="Galerie"
        title="La CRA en images"
        lead="Photos officielles des formations, rencontres et actions de la commission."
      />
      <section className="section">
        <div className="container">
          {items.length ? (
            <div className="gallery-grid">
              {items.map((item) => (
                <figure className="gallery-item" key={item.id}>
                  <img
                    src={`/api/documents/${item.document_id}`}
                    alt={item.caption || item.title}
                    loading="lazy"
                  />
                  <figcaption>
                    <strong>{item.title}</strong>
                    {item.caption ? <span>{item.caption}</span> : null}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <EmptyState
              title="La galerie officielle est en préparation"
              actionHref="/contact"
              actionLabel="Proposer une photo"
            >
              Aucune photo n’a encore été publiée. Les images ajoutées par la
              commission apparaîtront ici après validation. Les photos doivent
              être libres de droits ou autorisées par leurs auteurs.
            </EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
