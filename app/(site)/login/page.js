import Link from "next/link";
import { redirect } from "next/navigation";
import Logo from "@/components/logo";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import { loginAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { noticeFromSearchParams } from "@/lib/action-helpers";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }) {
  const user = await getCurrentUser();
  if (user) redirect("/espace");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);

  return (
    <section className="auth-section">
      <div className="container auth-grid">
        <aside className="auth-brand">
          <div className="auth-logo-card">
            <Logo />
          </div>
          <p className="eyebrow eyebrow-light">Espace personnel</p>
          <h1>Votre arbitrage,<br />organisé.</h1>
          <p>
            Retrouvez vos désignations, vos disponibilités et vos échanges avec
            la commission dans un espace sécurisé.
          </p>
          <ul className="auth-points">
            <li>✓ Désignations et confirmations</li>
            <li>✓ Suivi des candidatures</li>
            <li>✓ Messages et notifications</li>
          </ul>
          <div className="auth-slogan">À Nous l’Excellence</div>
        </aside>

        <div className="auth-card">
          <p className="eyebrow">Connexion</p>
          <h2>Accéder à mon espace</h2>
          <p className="form-intro">
            Utilisez l’adresse e-mail et le mot de passe associés à votre compte.
          </p>
          <Notice success={success} error={error} />
          <form action={loginAction} className="form-stack">
            <input type="hidden" name="_return" value="/login" />
            <div className="field">
              <label htmlFor="login-email">Adresse e-mail *</label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                maxLength={254}
                autoFocus
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">Mot de passe *</label>
              <input
                id="login-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                maxLength={200}
              />
            </div>
            <SubmitButton pendingLabel="Connexion…">Se connecter</SubmitButton>
          </form>
          <div className="auth-links">
            <p>
              Pas encore de compte ?{" "}
              <Link href="/register">Créer un compte</Link>
            </p>
            <p className="fine-print">
              Mot de passe oublié ? La réinitialisation automatique n’est pas
              encore disponible. Contactez la CRA via le formulaire de contact.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
