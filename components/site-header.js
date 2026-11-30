import Logo from "@/components/logo";
import Link from "next/link";
import { PUBLIC_NAV, SITE } from "@/lib/constants";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { getCsrfToken } from "@/lib/auth";

function dashboardPath(user) {
  if (user.role === "admin") return "/admin";
  if (user.role === "candidate") return "/candidat";
  return "/arbitre";
}

export default async function SiteHeader() {
  const user = await getCurrentUser();
  const csrf = user ? await getCsrfToken() : "";

  return (
    <header className="site-header">
      <div className="utility-bar">
        <div className="container utility-inner">
          <span className="utility-slogan">{SITE.slogan}</span>
          <span className="utility-separator" aria-hidden="true" />
          <span>Commission Régionale des Arbitres — Bingerville, Côte d’Ivoire</span>
          <span className="utility-spacer" />
          <Link href="/contact">Nous contacter</Link>
        </div>
      </div>
      <div className="container header-main">
        <Logo priority />
        <nav className="desktop-nav" aria-label="Navigation principale">
          {PUBLIC_NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <Link className="user-chip" href={dashboardPath(user)}>
                <span className="user-initials" aria-hidden="true">
                  {user.first_name?.[0]}
                  {user.last_name?.[0]}
                </span>
                <span className="user-chip-copy">
                  <small>Mon espace</small>
                  <strong>{user.first_name}</strong>
                </span>
              </Link>
              <form action={logoutAction} className="inline-form">
                <input type="hidden" name="_csrf" value={csrf} />
                <input type="hidden" name="_return" value="/" />
                <button className="button button-ghost button-small" type="submit">
                  Déconnexion
                </button>
              </form>
            </>
          ) : (
            <>
              <Link className="header-login" href="/login">
                Se connecter
              </Link>
              <Link className="button button-primary button-small" href="/register">
                Créer un compte
              </Link>
            </>
          )}
        </div>
        <details className="mobile-nav">
          <summary>
            <span className="menu-lines" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Menu
          </summary>
          <div className="mobile-panel">
            <nav aria-label="Navigation mobile">
              {PUBLIC_NAV.map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mobile-actions">
              {user ? (
                <>
                  <Link className="button button-primary" href={dashboardPath(user)}>
                    Ouvrir mon espace
                  </Link>
                  <form action={logoutAction}>
                    <input type="hidden" name="_csrf" value={csrf} />
                    <input type="hidden" name="_return" value="/" />
                    <button className="button button-outline" type="submit">
                      Déconnexion
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link className="button button-primary" href="/login">
                    Se connecter
                  </Link>
                  <Link className="button button-outline" href="/register">
                    Créer un compte
                  </Link>
                </>
              )}
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
