import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/dates";
import { getPublishedNewsBySlug } from "@/lib/public-data";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = await getPublishedNewsBySlug(slug);
  if (!article) return { title: "Actualité introuvable" };
  return { title: article.title, description: article.excerpt };
}

export default async function NewsDetailPage({ params }) {
  const { slug } = await params;
  const article = await getPublishedNewsBySlug(slug);
  if (!article) notFound();

  return (
    <article className="section article-page">
      <div className="container article-container">
        <Link className="back-link" href="/actualites">← Toutes les actualités</Link>
        <div className="meta-row">
          {article.tag ? <span className="tag">{article.tag}</span> : null}
          <time dateTime={article.published_at}>{formatDate(article.published_at)}</time>
        </div>
        <h1>{article.title}</h1>
        <p className="article-lead">{article.excerpt}</p>
        {article.image_id ? (
          <img
            className="article-image"
            src={`/api/documents/${article.image_id}`}
            alt=""
          />
        ) : null}
        <div className="article-body">{article.body}</div>
        <div className="article-footer">
          <div>
            <strong>Commission Régionale des Arbitres de Bingerville</strong>
            <span>À Nous l’Excellence</span>
          </div>
          <Link className="button button-outline button-small" href="/actualites">
            Retour aux actualités
          </Link>
        </div>
      </div>
    </article>
  );
}
