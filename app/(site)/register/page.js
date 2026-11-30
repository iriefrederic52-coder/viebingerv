import Link from "next/link";
import { redirect } from "next/navigation";
import Logo from "@/components/logo";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import { registerAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { noticeFromSearchParams } from "@/lib/action-helpers";

export const metadata = { title: "Créer un compte" };

export default async function RegisterPage({ searchParams }) {
  const user = await getCurrentUser();
  if (user) redirect("/espace");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);

  return (
    <section className="auth-section auth-section-register">
      <div className="container auth-grid auth-grid-wide">
        <aside className="auth-brand">
          <div className="auth-logo-card">
            <Logo />
          </div>
          <p className="eyebrow eyebrow-light">Rejoindre la CRA</p>
          <h1>Un compte,<br />un parcours.</h1>
          <p>
            Candidats et arbitres peuvent créer leur compte. La validation de
            la CRA reste indispensable pour accéder aux fonctions réservées aux
            arbitres confirmés.
          </p>
          <div className="auth-note">
            <strong>Important</strong>
            <p>
              L’inscription ne confère automatiquement ni le rôle d’arbitre
              confirmé, ni une fonction, ni un grade. Ces éléments sont validés
              par la Commission.
            </p>
          </div>
        </aside>

        <div className="auth-card">
          <p className="eyebrow">Inscription</p>
          <h2>Créer mon compte</h2>
          <Notice success={success} error={error} />
          <form action={registerAction} className="form-stack">
            <input type="hidden" name="_return" value="/register" />
            <fieldset className="account-type">
              <legend>Je crée un compte…</legend>
              <label className="type-option">
                <input type="radio" name="account_type" value="candidate" defaultChecked />
                <span>
                  <strong>Candidat</strong>
                  <small>Déposer une candidature et suivre son statut</small>
                </span>
              </label>
              <label className="type-option">
                <input type="radio" name="account_type" value="referee" />
                <span>
                  <strong>Arbitre</strong>
                  <small>Demander la validation de mon compte arbitre</small>
                </span>
              </label>
            </fieldset>

            <div className="field-row">
              <div className="field">
                <label htmlFor="register-first">Prénom *</label>
                <input id="register-first" name="first_name" required minLength={2} maxLength={80} autoComplete="given-name" />
              </div>
              <div className="field">
                <label htmlFor="register-last">Nom *</label>
                <input id="register-last" name="last_name" required minLength={2} maxLength={80} autoComplete="family-name" />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="register-email">Adresse e-mail *</label>
                <input id="register-email" name="email" type="email" required maxLength={254} autoComplete="email" />
              </div>
              <div className="field">
                <label htmlFor="register-phone">Téléphone</label>
                <input id="register-phone" name="phone" type="tel" maxLength={30} autoComplete="tel" />
              </div>
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="register-password">Mot de passe *</label>
                <input
                  id="register-password"
                  name="password"
                  type="password"
                  required
                  minLength={10}
                  maxLength={200}
                  autoComplete="new-password"
                  aria-describedby="password-help"
                />
                <span className="field-hint" id="password-help">
                  10 caractères minimum, avec au moins une lettre et un chiffre.
                </span>
              </div>
              <div className="field">
                <label htmlFor="register-confirm">Confirmer le mot de passe *</label>
                <input
                  id="register-confirm"
                  name="password_confirm"
                  type="password"
                  required
                  minLength={10}
                  maxLength={200}
                  autoComplete="new-password"
                />
              </div>
            </div>
            <label className="checkbox-row">
              <input type="checkbox" name="privacy" required />
              <span>
                J’accepte que mes données soient utilisées pour gérer mon compte
                et ma relation avec la CRA. Voir la{" "}
                <Link href="/confidentialite">politique de confidentialité</Link>.
              </span>
            </label>
            <SubmitButton pendingLabel="Création du compte…">Créer mon compte</SubmitButton>
          </form>
          <div className="auth-links">
            <p>
              Vous avez déjà un compte ? <Link href="/login">Se connecter</Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
