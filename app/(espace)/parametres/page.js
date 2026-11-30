import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import { requireUser } from "@/lib/auth";
import { changePasswordAction } from "@/app/actions/auth";
import { noticeFromSearchParams } from "@/lib/action-helpers";

export const metadata = { title: "Paramètres" };

export default async function SettingsPage({ searchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);

  return (
    <>
      <DashboardTitle
        eyebrow="Compte"
        title="Paramètres et sécurité"
        lead="Gérez votre mot de passe et consultez les informations de votre compte."
      />
      <Notice success={success} error={error} />
      <div className="settings-grid">
        <section className="panel">
          <h2>Informations du compte</h2>
          <dl className="detail-list">
            <div><dt>Nom</dt><dd>{user.first_name} {user.last_name}</dd></div>
            <div><dt>Adresse e-mail</dt><dd>{user.email}</dd></div>
            <div><dt>Téléphone</dt><dd>{user.phone || "Non renseigné"}</dd></div>
            <div><dt>Type de compte</dt><dd>{user.role === "admin" ? "Administration" : user.role === "referee" ? "Arbitre" : "Candidat"}</dd></div>
            {user.role === "referee" ? (
              <>
                <div><dt>Statut</dt><dd>{user.membership_status === "active" ? "Validé" : "En attente"}</dd></div>
                <div><dt>Fonction</dt><dd>{user.referee_function === "central" ? "Arbitre central" : user.referee_function === "assistant" ? "Arbitre assistant" : "À attribuer par la CRA"}</dd></div>
                <div><dt>Grade</dt><dd>{user.grade ? user.grade.charAt(0).toUpperCase() + user.grade.slice(1) : "À attribuer par la CRA"}</dd></div>
              </>
            ) : null}
          </dl>
          {user.role === "referee" ? (
            <Link className="button button-outline button-small" href="/arbitre/profil">Modifier mon profil arbitre</Link>
          ) : user.role === "candidate" ? (
            <Link className="button button-outline button-small" href="/candidat/dossier">Ouvrir mon dossier</Link>
          ) : null}
        </section>

        <section className="panel">
          <h2>Modifier le mot de passe</h2>
          <p className="form-intro">
            Après modification, les autres sessions ouvertes seront déconnectées.
          </p>
          <form action={changePasswordAction} className="form-stack">
            <input type="hidden" name="_csrf" value={user.csrf_token} />
            <input type="hidden" name="_return" value="/parametres" />
            <div className="field">
              <label htmlFor="current-password">Mot de passe actuel *</label>
              <input id="current-password" name="current_password" type="password" required autoComplete="current-password" maxLength={200} />
            </div>
            <div className="field">
              <label htmlFor="new-password">Nouveau mot de passe *</label>
              <input id="new-password" name="new_password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" aria-describedby="new-password-help" />
              <span className="field-hint" id="new-password-help">10 caractères minimum, avec au moins une lettre et un chiffre.</span>
            </div>
            <div className="field">
              <label htmlFor="new-password-confirm">Confirmer le nouveau mot de passe *</label>
              <input id="new-password-confirm" name="new_password_confirm" type="password" required minLength={10} maxLength={200} autoComplete="new-password" />
            </div>
            <SubmitButton pendingLabel="Modification…">Modifier le mot de passe</SubmitButton>
          </form>
        </section>
      </div>
    </>
  );
}
