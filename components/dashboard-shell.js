import Link from "next/link";
import Logo from "@/components/logo";
import MobileTabBar from "@/components/mobile-tab-bar";
import { SITE } from "@/lib/constants";
import { logoutAction } from "@/app/actions/auth";
import { getCsrfToken } from "@/lib/auth";

export default async function DashboardShell({ user, nav, mobileTabs = [], unread = 0, children }) {
  const csrf = await getCsrfToken();
  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="dashboard-header-inner">
          <Logo />
          <div className="dashboard-identity">
            <span className="dashboard-context">{SITE.shortName}</span>
            <span className="dashboard-user">
              {user.first_name} {user.last_name}
            </span>
          </div>
          <div className="dashboard-tools">
            <Link
              className="icon-link"
              href="/notifications"
              aria-label={`Notifications${unread ? `, ${unread} non lues` : ""}`}
            >
              <span className="bell-icon" aria-hidden="true" />
              <span>Notifications</span>
              {unread ? <span className="count-dot">{unread}</span> : null}
            </Link>
            <Link className="icon-link desktop-only" href="/">
              Voir le site public
            </Link>
            <form action={logoutAction} className="inline-form">
              <input type="hidden" name="_csrf" value={csrf} />
              <input type="hidden" name="_return" value="/" />
              <button className="button button-ghost button-small" type="submit">
                Déconnexion
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="dashboard-layout">
        <aside className="dashboard-sidebar">
          <div className="sidebar-heading">
            <span className="eyebrow">Mon espace</span>
            <strong>{user.role === "admin" ? "Administration" : user.role === "referee" ? "Arbitre" : "Candidat"}</strong>
          </div>
          <nav className="sidebar-nav" aria-label="Navigation de l’espace">
            {nav.map((item) => (
              <Link key={item.href} href={item.href}>
                <span className="nav-marker" aria-hidden="true" />
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="sidebar-foot">
            {user.role === "referee" ? (
              <>
                <span className={`badge badge-${user.membership_status}`}>
                  Compte {user.membership_status === "active" ? "validé" : "en attente"}
                </span>
                <Link href="/arbitre/profil">Voir mon profil</Link>
              </>
            ) : null}
            {user.role === "candidate" ? (
              <Link href="/candidat/dossier">Compléter mon dossier</Link>
            ) : null}
            <Link href="/">Retour au site</Link>
          </div>
        </aside>
        <div className="mobile-section-menu">
          <details className="inline-details">
            <summary>Toutes les sections</summary>
            <nav
              className="mobile-section-nav"
              aria-label="Toutes les sections de l’espace"
            >
              {nav.map((item) => (
                <Link key={item.href} href={item.href}>
                  <span className="nav-marker" aria-hidden="true" />
                  {item.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
        <main className="dashboard-main" id="contenu">
          {children}
        </main>
      </div>
      {mobileTabs.length ? (
        <MobileTabBar items={mobileTabs} label="Navigation rapide de l’espace" />
      ) : null}
    </div>
  );
}
