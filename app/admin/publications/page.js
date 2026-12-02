import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import EmptyState from "@/components/empty-state";
import StatusBadge from "@/components/status-badge";
import Icon from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import {
  listAdminAnnouncements,
  listAdminEvents,
  listAdminGallery,
  listAdminNews,
  listAdminPartners,
} from "@/lib/admin-data";
import {
  broadcastAnnouncementAction,
  deleteContentAction,
  saveAnnouncementAction,
  saveEventAction,
  saveGalleryAction,
  saveNewsAction,
  savePartnerAction,
  setContentStatusAction,
} from "@/app/actions/admin";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime, formatDateTimeInput } from "@/lib/dates";

export const metadata = { title: "Publications" };

const TABS = [
  { key: "actualites", label: "Actualités" },
  { key: "evenements", label: "Événements" },
  { key: "galerie", label: "Galerie" },
  { key: "partenaires", label: "Partenaires" },
  { key: "annonces", label: "Annonces internes" },
];

function tabHref(tab, edit = null) {
  const url = `/admin/publications?tab=${tab}`;
  return edit ? `${url}&edit=${edit}` : url;
}

function ContentStatusControls({ user, type, item, returnPath }) {
  return (
    <div className="data-row-actions">
      <StatusBadge status={item.status} />
      <form action={setContentStatusAction} className="inline-form">
        <input type="hidden" name="_csrf" value={user.csrf_token} />
        <input type="hidden" name="_return" value={returnPath} />
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="id" value={item.id} />
        <input
          type="hidden"
          name="status"
          value={item.status === "published" ? "draft" : "published"}
        />
        <SubmitButton className="button button-ghost button-small" pendingLabel="…">
          {item.status === "published" ? "Dépublier" : "Publier"}
        </SubmitButton>
      </form>
      <Link className="button button-outline button-small" href={tabHref(returnPath.split("tab=")[1], item.id)}>
        Modifier
      </Link>
      <form action={deleteContentAction} className="inline-form">
        <input type="hidden" name="_csrf" value={user.csrf_token} />
        <input type="hidden" name="_return" value={returnPath} />
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="id" value={item.id} />
        <SubmitButton
          className="button button-danger button-small"
          pendingLabel="…"
          confirm="Supprimer définitivement ce contenu ?"
        >
          Supprimer
        </SubmitButton>
      </form>
    </div>
  );
}

function AdminFormFields({ user, item }) {
  return (
    <>
      <input type="hidden" name="_csrf" value={user.csrf_token} />
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
    </>
  );
}

function NewsForm({ user, item, returnPath, writable }) {
  if (!writable) return null;
  return (
    <details className="inline-details" open={Boolean(item)}>
      <summary>{item ? "Modifier l’actualité" : "+ Nouvelle actualité"}</summary>
      <div className="details-body">
        <form action={saveNewsAction} className="admin-form">
          <AdminFormFields user={user} item={item} />
          <input type="hidden" name="_return" value={returnPath} />
          <div className="field">
            <label htmlFor="news-title">Titre *</label>
            <input
              id="news-title"
              name="title"
              required
              minLength={5}
              maxLength={200}
              defaultValue={item?.title || ""}
            />
          </div>
          <div className="field">
            <label htmlFor="news-excerpt">Résumé *</label>
            <textarea
              id="news-excerpt"
              name="excerpt"
              required
              minLength={10}
              maxLength={500}
              rows={2}
              defaultValue={item?.excerpt || ""}
            />
          </div>
          <div className="field">
            <label htmlFor="news-body">Contenu *</label>
            <textarea
              id="news-body"
              name="body"
              required
              minLength={20}
              maxLength={20000}
              rows={7}
              defaultValue={item?.body || ""}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="news-tag">Étiquette</label>
              <input
                id="news-tag"
                name="tag"
                maxLength={60}
                defaultValue={item?.tag || ""}
                placeholder="Formation, Désignations…"
              />
            </div>
            <div className="field">
              <label htmlFor="news-status">Statut</label>
              <select id="news-status" name="status" defaultValue={item?.status || "draft"}>
                <option value="draft">Brouillon</option>
                <option value="published">Publié</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="news-image">Image (JPEG ou PNG, 5 Mo max.)</label>
            <input id="news-image" name="image" type="file" accept="image/jpeg,image/png" />
            {item?.image_id ? (
              <a className="file-chip" href={`/api/documents/${item.image_id}`} target="_blank" rel="noreferrer">
                <Icon name="file" size={15} /> Image actuelle
              </a>
            ) : null}
          </div>
          <SubmitButton pendingLabel="Enregistrement…">
            {item ? "Enregistrer l’actualité" : "Créer l’actualité"}
          </SubmitButton>
        </form>
      </div>
    </details>
  );
}

function EventForm({ user, item, returnPath, writable }) {
  if (!writable) return null;
  return (
    <details className="inline-details" open={Boolean(item)}>
      <summary>{item ? "Modifier l’événement" : "+ Nouvel événement"}</summary>
      <div className="details-body">
        <form action={saveEventAction} className="admin-form">
          <AdminFormFields user={user} item={item} />
          <input type="hidden" name="_return" value={returnPath} />
          <div className="field">
            <label htmlFor="event-title">Titre *</label>
            <input
              id="event-title"
              name="title"
              required
              minLength={3}
              maxLength={200}
              defaultValue={item?.title || ""}
            />
          </div>
          <div className="field">
            <label htmlFor="event-description">Description</label>
            <textarea
              id="event-description"
              name="description"
              maxLength={4000}
              rows={3}
              defaultValue={item?.description || ""}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="event-start">Date et heure (Abidjan) *</label>
              <input
                id="event-start"
                name="starts_at"
                type="datetime-local"
                required
                defaultValue={item ? formatDateTimeInput(item.starts_at) : ""}
              />
            </div>
            <div className="field">
              <label htmlFor="event-location">Lieu *</label>
              <input
                id="event-location"
                name="location"
                required
                minLength={2}
                maxLength={200}
                defaultValue={item?.location || ""}
              />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="event-type">Type</label>
              <input
                id="event-type"
                name="type"
                maxLength={60}
                defaultValue={item?.type || ""}
                placeholder="Formation, réunion, tournoi…"
              />
            </div>
            <div className="field">
              <label htmlFor="event-status">Statut</label>
              <select id="event-status" name="status" defaultValue={item?.status || "draft"}>
                <option value="draft">Brouillon</option>
                <option value="published">Publié</option>
              </select>
            </div>
          </div>
          <SubmitButton pendingLabel="Enregistrement…">
            {item ? "Enregistrer l’événement" : "Créer l’événement"}
          </SubmitButton>
        </form>
      </div>
    </details>
  );
}

function GalleryForm({ user, item, returnPath, writable }) {
  if (!writable) return null;
  return (
    <details className="inline-details" open={Boolean(item)}>
      <summary>{item ? "Modifier la photo" : "+ Ajouter une photo"}</summary>
      <div className="details-body">
        <form action={saveGalleryAction} className="admin-form">
          <AdminFormFields user={user} item={item} />
          <input type="hidden" name="_return" value={returnPath} />
          <div className="field-row">
            <div className="field">
              <label htmlFor="gallery-title">Titre *</label>
              <input
                id="gallery-title"
                name="title"
                required
                minLength={2}
                maxLength={200}
                defaultValue={item?.title || ""}
              />
            </div>
            <div className="field">
              <label htmlFor="gallery-status">Statut</label>
              <select id="gallery-status" name="status" defaultValue={item?.status || "draft"}>
                <option value="draft">Brouillon</option>
                <option value="published">Publié</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="gallery-caption">Légende</label>
            <textarea
              id="gallery-caption"
              name="caption"
              maxLength={500}
              rows={2}
              defaultValue={item?.caption || ""}
            />
          </div>
          <div className="field">
            <label htmlFor="gallery-image">
              Image {item ? "(facultative pour remplacer l’actuelle)" : "*"}
            </label>
            <input
              id="gallery-image"
              name="image"
              type="file"
              required={!item}
              accept="image/jpeg,image/png"
            />
          </div>
          <SubmitButton pendingLabel="Enregistrement…">
            {item ? "Enregistrer la photo" : "Ajouter la photo"}
          </SubmitButton>
        </form>
      </div>
    </details>
  );
}

function PartnerForm({ user, item, returnPath, writable }) {
  if (!writable) return null;
  return (
    <details className="inline-details" open={Boolean(item)}>
      <summary>{item ? "Modifier le partenaire" : "+ Nouveau partenaire"}</summary>
      <div className="details-body">
        <form action={savePartnerAction} className="admin-form">
          <AdminFormFields user={user} item={item} />
          <input type="hidden" name="_return" value={returnPath} />
          <div className="field-row">
            <div className="field">
              <label htmlFor="partner-name">Nom *</label>
              <input
                id="partner-name"
                name="name"
                required
                minLength={2}
                maxLength={160}
                defaultValue={item?.name || ""}
              />
            </div>
            <div className="field">
              <label htmlFor="partner-website">Site web</label>
              <input
                id="partner-website"
                name="website"
                maxLength={300}
                defaultValue={item?.website || ""}
                placeholder="https://"
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="partner-description">Description</label>
            <textarea
              id="partner-description"
              name="description"
              maxLength={2000}
              rows={3}
              defaultValue={item?.description || ""}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="partner-logo">Logo (JPEG ou PNG)</label>
              <input id="partner-logo" name="image" type="file" accept="image/jpeg,image/png" />
            </div>
            <div className="field">
              <label htmlFor="partner-status">Statut</label>
              <select id="partner-status" name="status" defaultValue={item?.status || "draft"}>
                <option value="draft">Brouillon</option>
                <option value="published">Publié</option>
              </select>
            </div>
          </div>
          <SubmitButton pendingLabel="Enregistrement…">
            {item ? "Enregistrer le partenaire" : "Créer le partenaire"}
          </SubmitButton>
        </form>
      </div>
    </details>
  );
}

function AnnouncementForm({ user, item, returnPath, writable }) {
  if (!writable) return null;
  return (
    <details className="inline-details" open={Boolean(item)}>
      <summary>{item ? "Modifier l’annonce" : "+ Nouvelle annonce interne"}</summary>
      <div className="details-body">
        <form action={saveAnnouncementAction} className="admin-form">
          <AdminFormFields user={user} item={item} />
          <input type="hidden" name="_return" value={returnPath} />
          <div className="field">
            <label htmlFor="announcement-title">Titre *</label>
            <input
              id="announcement-title"
              name="title"
              required
              minLength={3}
              maxLength={200}
              defaultValue={item?.title || ""}
            />
          </div>
          <div className="field">
            <label htmlFor="announcement-body">Contenu *</label>
            <textarea
              id="announcement-body"
              name="body"
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              defaultValue={item?.body || ""}
            />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="announcement-audience">Public</label>
              <select
                id="announcement-audience"
                name="audience"
                defaultValue={item?.audience || "all"}
              >
                <option value="all">Tous les comptes validés</option>
                <option value="referees">Arbitres</option>
                <option value="candidates">Candidats</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="announcement-status">Statut</label>
              <select
                id="announcement-status"
                name="status"
                defaultValue={item?.status || "draft"}
              >
                <option value="draft">Brouillon</option>
                <option value="published">Publié</option>
              </select>
            </div>
          </div>
          <SubmitButton pendingLabel="Enregistrement…">
            {item ? "Enregistrer l’annonce" : "Créer l’annonce"}
          </SubmitButton>
        </form>
      </div>
    </details>
  );
}

export default async function AdminPublicationsPage({ searchParams }) {
  const user = await requireAdmin("publications:read");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const tab = TABS.some((item) => item.key === params.tab) ? params.tab : "actualites";
  const edit = typeof params.edit === "string" ? params.edit : null;
  const writable = can(user, "publications:write");
  const returnPath = `/admin/publications?tab=${tab}`;

  const news = tab === "actualites" ? await listAdminNews() : [];
  const events = tab === "evenements" ? await listAdminEvents() : [];
  const gallery = tab === "galerie" ? await listAdminGallery() : [];
  const partners = tab === "partenaires" ? await listAdminPartners() : [];
  const announcements = tab === "annonces" ? await listAdminAnnouncements() : [];

  const editing =
    (tab === "actualites" && news.find((item) => item.id === edit)) ||
    (tab === "evenements" && events.find((item) => item.id === edit)) ||
    (tab === "galerie" && gallery.find((item) => item.id === edit)) ||
    (tab === "partenaires" && partners.find((item) => item.id === edit)) ||
    (tab === "annonces" && announcements.find((item) => item.id === edit)) ||
    null;

  return (
    <>
      <DashboardTitle
        eyebrow="Publications"
        title="Contenus du site"
        lead="Gérez les actualités, l’agenda, la galerie, les partenaires et les annonces internes. Un contenu en brouillon n’est jamais visible publiquement."
      />
      <Notice success={success} error={error} />

      <nav className="admin-tabs" aria-label="Types de publication">
        {TABS.map((item) => (
          <Link
            key={item.key}
            className={tab === item.key ? "is-active" : ""}
            href={tabHref(item.key)}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {!writable ? (
        <p className="admin-note">
          Votre rôle permet de consulter les publications, mais pas de les
          modifier.
        </p>
      ) : null}

      {tab === "actualites" ? (
        <>
          <NewsForm user={user} item={editing} returnPath={returnPath} writable={writable} />
          <section className="panel">
            <div className="panel-head">
              <h2>Actualités</h2>
              <span className="badge badge-neutral">{news.length}</span>
            </div>
            {news.length ? (
              <div>
                {news.map((item) => (
                  <div className="data-row" key={item.id}>
                    <div className="data-row-main">
                      <strong>{item.title}</strong>
                      <span>
                        {item.tag ? `${item.tag} · ` : ""}
                        {item.published_at
                          ? `publié le ${formatDateTime(item.published_at)}`
                          : `créé le ${formatDateTime(item.created_at)}`}
                      </span>
                    </div>
                    <ContentStatusControls
                      user={user}
                      type="news"
                      item={item}
                      returnPath={returnPath}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="Aucune actualité">
                Publiez les informations officielles de la CRA : formations,
                désignations, résultats et vie de la commission.
              </EmptyState>
            )}
          </section>
        </>
      ) : null}

      {tab === "evenements" ? (
        <>
          <EventForm user={user} item={editing} returnPath={returnPath} writable={writable} />
          <section className="panel">
            <div className="panel-head">
              <h2>Événements</h2>
              <span className="badge badge-neutral">{events.length}</span>
            </div>
            {events.length ? (
              <div>
                {events.map((item) => (
                  <div className="data-row" key={item.id}>
                    <div className="data-row-main">
                      <strong>{item.title}</strong>
                      <span>
                        {formatDateTime(item.starts_at)} · {item.location}
                        {item.type ? ` · ${item.type}` : ""}
                      </span>
                    </div>
                    <ContentStatusControls
                      user={user}
                      type="event"
                      item={item}
                      returnPath={returnPath}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="Aucun événement">
                Ajoutez les formations, réunions et rencontres de la CRA pour
                alimenter l’agenda public.
              </EmptyState>
            )}
          </section>
        </>
      ) : null}

      {tab === "galerie" ? (
        <>
          <GalleryForm user={user} item={editing} returnPath={returnPath} writable={writable} />
          <section className="panel">
            <div className="panel-head">
              <h2>Galerie</h2>
              <span className="badge badge-neutral">{gallery.length}</span>
            </div>
            {gallery.length ? (
              <div>
                {gallery.map((item) => (
                  <div className="data-row" key={item.id}>
                    <div className="data-row-main">
                      <strong>{item.title}</strong>
                      <span>{item.caption || "Sans légende"}</span>
                    </div>
                    <ContentStatusControls
                      user={user}
                      type="gallery"
                      item={item}
                      returnPath={returnPath}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="Aucune photo">
                Ajoutez des images JPEG ou PNG pour illustrer les activités de
                la commission.
              </EmptyState>
            )}
          </section>
        </>
      ) : null}

      {tab === "partenaires" ? (
        <>
          <PartnerForm user={user} item={editing} returnPath={returnPath} writable={writable} />
          <section className="panel">
            <div className="panel-head">
              <h2>Partenaires</h2>
              <span className="badge badge-neutral">{partners.length}</span>
            </div>
            {partners.length ? (
              <div>
                {partners.map((item) => (
                  <div className="data-row" key={item.id}>
                    <div className="data-row-main">
                      <strong>{item.name}</strong>
                      <span>{item.description || item.website || "—"}</span>
                    </div>
                    <ContentStatusControls
                      user={user}
                      type="partner"
                      item={item}
                      returnPath={returnPath}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="Aucun partenaire">
                Présentez les institutions et organisations qui soutiennent la
                CRA.
              </EmptyState>
            )}
          </section>
        </>
      ) : null}

      {tab === "annonces" ? (
        <>
          <AnnouncementForm
            user={user}
            item={editing}
            returnPath={returnPath}
            writable={writable}
          />
          <section className="panel">
            <div className="panel-head">
              <h2>Annonces internes</h2>
              <span className="badge badge-neutral">{announcements.length}</span>
            </div>
            {announcements.length ? (
              <div>
                {announcements.map((item) => (
                  <div className="data-row" key={item.id}>
                    <div className="data-row-main">
                      <strong>{item.title}</strong>
                      <span>
                        Public :{" "}
                        {item.audience === "referees"
                          ? "Arbitres"
                          : item.audience === "candidates"
                            ? "Candidats"
                            : "Tous"}{" "}
                        ·{" "}
                        {item.published_at
                          ? `publiée le ${formatDateTime(item.published_at)}`
                          : "brouillon"}
                      </span>
                    </div>
                    <div className="data-row-actions">
                      <StatusBadge status={item.status} />
                      {item.status === "published" ? (
                        <form action={broadcastAnnouncementAction} className="inline-form">
                          <input type="hidden" name="_csrf" value={user.csrf_token} />
                          <input type="hidden" name="_return" value={returnPath} />
                          <input type="hidden" name="announcement_id" value={item.id} />
                          <SubmitButton
                            className="button button-dark button-small"
                            pendingLabel="Diffusion…"
                            confirm="Envoyer cette annonce dans les espaces des destinataires ?"
                          >
                            Diffuser
                          </SubmitButton>
                        </form>
                      ) : null}
                      <Link
                        className="button button-outline button-small"
                        href={tabHref("annonces", item.id)}
                      >
                        Modifier
                      </Link>
                      <form action={deleteContentAction} className="inline-form">
                        <input type="hidden" name="_csrf" value={user.csrf_token} />
                        <input type="hidden" name="_return" value={returnPath} />
                        <input type="hidden" name="type" value="announcement" />
                        <input type="hidden" name="id" value={item.id} />
                        <SubmitButton
                          className="button button-danger button-small"
                          pendingLabel="…"
                          confirm="Supprimer définitivement cette annonce ?"
                        >
                          Supprimer
                        </SubmitButton>
                      </form>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="Aucune annonce">
                Les annonces internes apparaissent dans l’espace des arbitres et
                des candidats, jamais sur le site public.
              </EmptyState>
            )}
          </section>
        </>
      ) : null}

      <div className="rules-panel">
        <h2>Règles de publication</h2>
        <ul>
          <li>Un contenu en brouillon n’est visible ni du public ni des comptes.</li>
          <li>La diffusion d’une annonce crée une notification interne par destinataire.</li>
          <li>Les images sont validées par type et taille avant enregistrement.</li>
          <li>Chaque création, modification et suppression est journalisée.</li>
        </ul>
      </div>
    </>
  );
}
