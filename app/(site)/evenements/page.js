import PageIntro from "@/components/page-intro";
import EmptyState from "@/components/empty-state";
import Icon from "@/components/icons";
import { formatDate, formatDateTime } from "@/lib/dates";
import { listPublishedEvents } from "@/lib/public-data";

export const metadata = { title: "Événements" };

export default async function EventsPage() {
  const events = await listPublishedEvents({ upcomingOnly: true, limit: 60 });
  return (
    <>
      <PageIntro
        eyebrow="Agenda"
        title="Événements et rendez-vous"
        lead="Formations, réunions et journées de compétition confirmées par la commission."
      />
      <section className="section">
        <div className="container">
          {events.length ? (
            <div className="agenda-list">
              {events.map((event) => {
                const date = new Date(event.starts_at);
                return (
                  <article className="agenda-item" key={event.id}>
                    <div className="agenda-date">
                      <strong>{date.getUTCDate()}</strong>
                      <span>
                        {new Intl.DateTimeFormat("fr-FR", {
                          month: "short",
                          timeZone: "Africa/Abidjan",
                        }).format(date)}
                      </span>
                      <small>{date.getUTCFullYear()}</small>
                    </div>
                    <div className="agenda-body">
                      <div className="meta-row">
                        {event.type ? <span className="tag">{event.type}</span> : null}
                        <time dateTime={event.starts_at}>{formatDate(event.starts_at)}</time>
                      </div>
                      <h2>{event.title}</h2>
                      {event.description ? <p>{event.description}</p> : null}
                      <div className="event-facts">
                        <span><Icon name="clock" size={16} />{formatDateTime(event.starts_at).split(" à ").pop()}</span>
                        <span><Icon name="map" size={16} />{event.location}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Aucun événement confirmé"
              actionHref="/contact"
              actionLabel="Contacter la CRA"
            >
              L’agenda officiel sera publié au fur et à mesure de la
              confirmation des dates. Aucun événement n’est affiché tant qu’il
              n’a pas été validé par la commission.
            </EmptyState>
          )}
        </div>
      </section>
    </>
  );
}
