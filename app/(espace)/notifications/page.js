import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import { requireUser } from "@/lib/auth";
import { listNotifications } from "@/lib/notifications";
import { markAllNotificationsAction, markNotificationAction } from "@/app/actions/notifications";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const notifications = await listNotifications(user.id);
  const csrf = user.csrf_token;

  return (
    <>
      <DashboardTitle
        eyebrow="Activité"
        title="Notifications"
        lead="Les notifications internes de la plateforme. Aucun e-mail ou SMS externe n’est envoyé tant que ce service n’est pas configuré."
        actions={
          notifications.some((item) => !item.read_at) ? (
            <form action={markAllNotificationsAction}>
              <input type="hidden" name="_csrf" value={csrf} />
              <input type="hidden" name="_return" value="/notifications" />
              <SubmitButton className="button button-outline button-small" pendingLabel="Traitement…">
                Tout marquer comme lu
              </SubmitButton>
            </form>
          ) : null
        }
      />
      <Notice success={success} error={error} />
      <div className="notification-list">
        {notifications.length ? (
          notifications.map((item) => (
            <article className={`notification-item ${item.read_at ? "" : "is-unread"}`} key={item.id}>
              <span className="notification-dot" aria-hidden="true" />
              <div className="notification-body">
                <div className="meta-row">
                  <span className="tag">{item.type}</span>
                  <time dateTime={item.created_at}>{formatDateTime(item.created_at)}</time>
                  {!item.read_at ? <span className="unread-label">Non lue</span> : null}
                </div>
                <h2>{item.title}</h2>
                <p>{item.body}</p>
                <div className="button-row">
                  {item.link ? (
                    <Link className="button button-outline button-small" href={item.link}>
                      Ouvrir
                    </Link>
                  ) : null}
                  {!item.read_at ? (
                    <form action={markNotificationAction}>
                      <input type="hidden" name="_csrf" value={csrf} />
                      <input type="hidden" name="_return" value="/notifications" />
                      <input type="hidden" name="notification_id" value={item.id} />
                      <SubmitButton className="button button-ghost button-small" pendingLabel="…">
                        Marquer comme lue
                      </SubmitButton>
                    </form>
                  ) : null}
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="empty-state">
            <div className="empty-mark" aria-hidden="true">CRA</div>
            <h3>Aucune notification</h3>
            <p>Les alertes liées à vos désignations, messages et dossiers apparaîtront ici.</p>
          </div>
        )}
      </div>
    </>
  );
}
