import Link from "next/link";
import PageIntro from "@/components/page-intro";
import EmptyState from "@/components/empty-state";
import { formatDate } from "@/lib/dates";
import { listPublishedNews } from "@/lib/public-data";

export const metadata = { title: "Actualités" };

export default async function NewsPage() {
  const news = await listPublishedNews(50);
  return (
    <>
      <PageIntro
        eyebrow="Vie de la commission"
        title="Actualités de la CRA"
        lead="Communiqués, informations et temps forts publiés par la Commission Régionale des Arbitres de Bingerville."
      />
      <section className="section">
        <div className="container">
          {news.length ? (
            <div className="news-page-grid">
              {news.map((item) => (
                <article className="news-feature" key={item.id}>
                  {item.image_id ? (
                    <img
                      className="news-feature-image"
                      src={`/api/documents/${item.image_id}`}
                      alt=""
                      loading="lazy"
                    />
                  ) : (
                    <div className="news-feature-image news-image-fallback" aria-hidden="true">
                      <span>CRA</span>
                    </div>
                  )}
                  <div className="news-feature-body">
                    <div className="meta-row">
                      {item.tag ? <span className="tag">{item.tag}</span> : null}
                      <time dateTime={item.published_at}>
                        {formatDate(item.published_at)}
                      </time>
                    </div>
                    <h2>
                      <Link href={`/actualites/${item.slug}`}>{item.title}</Link>
                    </h2>
                    <p>{item.excerpt}</p>
                    <Link className="text-link" href={`/actualites/${item.slug}`}>
                      Lire l’article
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Aucune actualité officielle publiée"
              actionHref="/contact"
              actionLabel="Contacter la CRA"
            >
              Cet espace accueillera les communiqués validés par la commission.
              Aucune information n’est publiée tant qu’elle n’a pas été
              officiellement transmise.
            </EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
