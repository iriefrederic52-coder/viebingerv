import Link from "next/link";
import Icon from "@/components/icons";
import EmptyState from "@/components/empty-state";
import { formatDate, formatDateShort, formatDateTime } from "@/lib/dates";
import { listPublishedEvents, listPublishedNews } from "@/lib/public-data";
import { SITE } from "@/lib/constants";

export const dynamic = "force-dynamic";

const services = [
  {
    icon: "whistle",
    title: "Désignations",
    copy: "Les désignations transmises par la FIF sont publiées par la CRA et suivies jusqu’à la confirmation des arbitres.",
    href: "/activites",
  },
  {
    icon: "shield",
    title: "Formation",
    copy: "La commission accompagne la formation, la progression et l’évaluation des arbitres de la région.",
    href: "/activites",
  },
  {
    icon: "users",
    title: "Candidatures",
    copy: "Les candidats déposent leur dossier en ligne et suivent son instruction par la CRA.",
    href: "/register",
  },
  {
    icon: "trophy",
    title: "Résultats",
    copy: "Les scores transmis par les arbitres ne sont publiés qu’après validation par un administrateur.",
    href: "/resultats",
  },
];

const steps = [
  {
    number: "01",
    title: "La FIF transmet",
    copy: "Les désignations sont adressées à la Commission Régionale des Arbitres.",
  },
  {
    number: "02",
    title: "La CRA publie",
    copy: "Un administrateur saisit et publie le match, la date, l’heure, le lieu et la fonction.",
  },
  {
    number: "03",
    title: "L’arbitre répond",
    copy: "Il confirme sa participation ou signale une indisponibilité dans son espace.",
  },
  {
    number: "04",
    title: "La CRA ajuste",
    copy: "En cas d’empêchement, le responsable des désignations organise le remplacement.",
  },
];

export default async function HomePage() {
  const news = await listPublishedNews(3);
  const events = await listPublishedEvents({ limit: 3 });

  return (
    <>
      <section className="hero">
        <div className="hero-texture" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow eyebrow-light">
              Commission Régionale des Arbitres — Bingerville
            </p>
            <h1>
              L’arbitrage,
              <span> au cœur du jeu.</span>
            </h1>
            <p className="hero-lead">
              Une plateforme au service des arbitres, des candidats et de la
              commission, pour une organisation claire, rigoureuse et
              transparente des compétitions régionales.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/register">
                Rejoindre la CRA
                <Icon name="arrow" size={18} />
              </Link>
              <Link className="button button-light" href="/la-cra">
                Découvrir la commission
              </Link>
            </div>
            <ul className="hero-points">
              <li>
                <Icon name="check" size={16} />
                Candidature en ligne
              </li>
              <li>
                <Icon name="check" size={16} />
                Suivi des désignations
              </li>
              <li>
                <Icon name="check" size={16} />
                Résultats validés par la CRA
              </li>
            </ul>
          </div>
          <div className="hero-panel">
            <div className="hero-panel-top">
              <span className="panel-kicker">Plateforme officielle</span>
              <span className="panel-year">Côte d’Ivoire</span>
            </div>
            <div className="hero-logo-card">
              <img
                src="/brand/cra-logo.jpeg"
                alt="Logo de la Commission Régionale des Arbitres de Bingerville"
                width="1224"
                height="676"
                fetchPriority="high"
              />
            </div>
            <div className="hero-panel-bottom">
              <div>
                <span className="panel-label">Slogan</span>
                <strong>{SITE.slogan}</strong>
              </div>
              <div className="hero-panel-mark" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="quick-band" aria-label="Accès rapides">
        <div className="container quick-grid">
          <Link href="/register" className="quick-item">
            <span className="quick-icon"><Icon name="file" /></span>
            <span>
              <strong>Déposer une candidature</strong>
              <small>Créer un compte candidat</small>
            </span>
            <Icon name="arrow" size={18} />
          </Link>
          <Link href="/login" className="quick-item">
            <span className="quick-icon"><Icon name="whistle" /></span>
            <span>
              <strong>Espace arbitre</strong>
              <small>Désignations et disponibilités</small>
            </span>
            <Icon name="arrow" size={18} />
          </Link>
          <Link href="/resultats" className="quick-item">
            <span className="quick-icon"><Icon name="trophy" /></span>
            <span>
              <strong>Résultats validés</strong>
              <small>Publiés après contrôle</small>
            </span>
            <Icon name="arrow" size={18} />
          </Link>
          <Link href="/contact" className="quick-item">
            <span className="quick-icon"><Icon name="mail" /></span>
            <span>
              <strong>Contacter la CRA</strong>
              <small>Question ou demande officielle</small>
            </span>
            <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Nos missions</p>
              <h2>Une commission au service du jeu</h2>
            </div>
            <Link className="text-link" href="/la-cra">
              En savoir plus <Icon name="arrow" size={16} />
            </Link>
          </div>
          <div className="service-grid">
            {services.map((service) => (
              <article className="service-card" key={service.title}>
                <span className="service-icon"><Icon name={service.icon} /></span>
                <h3>{service.title}</h3>
                <p>{service.copy}</p>
                <Link className="card-link" href={service.href}>
                  Découvrir <Icon name="arrow" size={15} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-cream">
        <div className="container split-layout">
          <div className="president-card">
            <p className="eyebrow">Mot du Président</p>
            <div className="quote-mark" aria-hidden="true">“</div>
            <h2>Un engagement collectif pour l’excellence</h2>
            <p>
              Le mot officiel du Président de la Commission Régionale des
              Arbitres de Bingerville sera publié ici dès réception du texte
              validé.
            </p>
            <div className="provisional-tag">Contenu provisoire — texte officiel à fournir</div>
            <Link className="text-link text-link-dark" href="/la-cra">
              Présentation de la CRA <Icon name="arrow" size={16} />
            </Link>
          </div>
          <div className="process-card">
            <p className="eyebrow">Désignations</p>
            <h2>Un processus consolidé, de la FIF au terrain</h2>
            <ol className="process-list">
              {steps.map((step) => (
                <li key={step.number}>
                  <span className="process-number">{step.number}</span>
                  <div>
                    <strong>{step.title}</strong>
                    <p>{step.copy}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="fine-print">
              Les disponibilités sont déclarées au plus tard à J-7. Après
              publication, la réponse de l’arbitre est attendue ; un rappel est
              prévu à J-3. Les indisponibilités ordinaires sont possibles
              jusqu’à 48 h avant le match, puis seule une urgence peut être
              signalée.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Vie de la commission</p>
              <h2>Actualités</h2>
            </div>
            <Link className="text-link" href="/actualites">
              Toutes les actualités <Icon name="arrow" size={16} />
            </Link>
          </div>
          {news.length ? (
            <div className="news-grid">
              {news.map((item) => (
                <article className="news-card" key={item.id}>
                  <div className="news-card-date">
                    <strong>{new Date(item.published_at || item.created_at).getDate()}</strong>
                    <span>
                      {new Intl.DateTimeFormat("fr-FR", {
                        month: "short",
                        timeZone: "Africa/Abidjan",
                      }).format(new Date(item.published_at || item.created_at))}
                    </span>
                  </div>
                  <div>
                    {item.tag ? <span className="tag">{item.tag}</span> : null}
                    <h3><Link href={`/actualites/${item.slug}`}>{item.title}</Link></h3>
                    <p>{item.excerpt}</p>
                    <Link className="card-link" href={`/actualites/${item.slug}`}>
                      Lire la suite <Icon name="arrow" size={15} />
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
              Les actualités de la commission apparaîtront ici après validation
              et publication par le responsable de la communication.
            </EmptyState>
          )}
        </div>
      </section>

      <section className="section section-dark">
        <div className="container events-home-grid">
          <div>
            <p className="eyebrow eyebrow-light">Agenda</p>
            <h2>Prochains événements</h2>
            <p className="section-lead">
              Formations, réunions et journées de compétition : le calendrier
              officiel sera publié par la CRA au fur et à mesure de sa
              confirmation.
            </p>
            <Link className="button button-primary" href="/evenements">
              Voir l’agenda
            </Link>
          </div>
          <div className="event-list">
            {events.length ? (
              events.map((event) => (
                <article className="event-row" key={event.id}>
                  <div className="event-date">
                    <strong>{new Date(event.starts_at).getUTCDate()}</strong>
                    <span>
                      {new Intl.DateTimeFormat("fr-FR", {
                        month: "short",
                        timeZone: "Africa/Abidjan",
                      }).format(new Date(event.starts_at))}
                    </span>
                  </div>
                  <div>
                    <h3>{event.title}</h3>
                    <p>{formatDateTime(event.starts_at)} · {event.location}</p>
                  </div>
                </article>
              ))
            ) : (
              <div className="event-empty">
                <Icon name="calendar" />
                <div>
                  <strong>Calendrier en cours de validation</strong>
                  <p>
                    Aucun événement officiel n’est publié pour le moment. La
                    CRA communiquera les dates confirmées.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container join-banner">
          <div>
            <p className="eyebrow">Vous souhaitez devenir arbitre ?</p>
            <h2>Votre parcours commence ici.</h2>
            <p>
              Créez votre compte candidat et déposez votre dossier. La CRA
              examinera votre candidature. L’inscription ne confère ni le rôle
              d’arbitre confirmé ni un grade : ceux-ci sont validés par la
              Commission.
            </p>
          </div>
          <div className="join-actions">
            <Link className="button button-primary" href="/register">
              Créer mon compte
              <Icon name="arrow" size={18} />
            </Link>
            <Link className="button button-outline" href="/activites">
              En savoir plus
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
