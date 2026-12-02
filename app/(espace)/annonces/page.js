import DashboardTitle from "@/components/dashboard-title";
import EmptyState from "@/components/empty-state";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Annonces" };

export default async function AnnouncementsPage() {
  const user = await requireUser();
  const audience =
    user.role === "admin" ? ["all", "referees", "candidates"] :
    user.role === "referee" ? ["all", "referees"] : ["all", "candidates"];
  const placeholders = audience.map(() => "?").join(",");
  const announcements = await getDb()
    .prepare(
      `SELECT * FROM announcements
       WHERE status = 'published' AND audience IN (${placeholders})
       ORDER BY published_at DESC, created_at DESC LIMIT 100`,
    )
    .all(...audience);

  return (
    <>
      <DashboardTitle
        eyebrow="Communication interne"
        title="Annonces de la CRA"
        lead="Informations publiées à l’attention des arbitres et des candidats."
      />
      {announcements.length ? (
        <div className="announcement-list">
          {announcements.map((item) => (
            <article className="announcement-card" key={item.id}>
              <div className="announcement-head">
                <span className="tag">
                  {item.audience === "all" ? "Tous" : item.audience === "referees" ? "Arbitres" : "Candidats"}
                </span>
                <time dateTime={item.published_at}>{formatDateTime(item.published_at)}</time>
              </div>
              <h2>{item.title}</h2>
              <p className="pre-line">{item.body}</p>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="Aucune annonce publiée">
          Les communications internes validées par la CRA apparaîtront ici.
        </EmptyState>
      )}
    </>
  );
}
