import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import StatusBadge from "@/components/status-badge";
import Icon from "@/components/icons";
import { requireReferee } from "@/lib/auth";
import { updateRefereeProfileAction } from "@/app/actions/referee";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { GRADES, REFEREE_FUNCTIONS } from "@/lib/constants";

export const metadata = { title: "Mon profil arbitre" };

export default async function RefereeProfilePage({ searchParams }) {
  const user = await requireReferee();
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);

  return (
    <>
      <DashboardTitle
        eyebrow="Profil"
        title="Mon profil arbitre"
        lead="Vos informations personnelles et votre situation sportive validée par la CRA."
      />
      <Notice success={success} error={error} />

      <div className="dashboard-columns">
        <section className="panel">
          <h2>Informations personnelles</h2>
          <form action={updateRefereeProfileAction} className="form-stack">
            <input type="hidden" name="_csrf" value={user.csrf_token} />
            <input type="hidden" name="_return" value="/arbitre/profil" />
            <div className="field-row">
              <div className="field">
                <label htmlFor="profile-first">Prénom *</label>
                <input id="profile-first" name="first_name" required minLength={2} maxLength={80} defaultValue={user.first_name} />
              </div>
              <div className="field">
                <label htmlFor="profile-last">Nom *</label>
                <input id="profile-last" name="last_name" required minLength={2} maxLength={80} defaultValue={user.last_name} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="profile-email">Adresse e-mail</label>
              <input id="profile-email" value={user.email} readOnly disabled />
              <span className="field-hint">La modification de l’adresse e-mail doit être demandée à la CRA.</span>
            </div>
            <div className="field">
              <label htmlFor="profile-phone">Téléphone</label>
              <input id="profile-phone" name="phone" type="tel" maxLength={30} autoComplete="tel" defaultValue={user.phone || ""} />
            </div>
            <SubmitButton pendingLabel="Enregistrement…">Enregistrer mon profil</SubmitButton>
          </form>
          <p className="fine-print">
            Pour modifier votre mot de passe, rendez-vous dans les{" "}
            <Link href="/parametres">paramètres du compte</Link>.
          </p>
        </section>

        <section className="panel">
          <h2>Situation sportive</h2>
          <dl className="detail-list">
            <div><dt>Statut du compte</dt><dd><StatusBadge status={user.membership_status} /></dd></div>
            <div><dt>Fonction</dt><dd>{user.referee_function ? REFEREE_FUNCTIONS[user.referee_function] : "À attribuer par la CRA"}</dd></div>
            <div><dt>Grade</dt><dd>{user.grade ? GRADES[user.grade].label : "À attribuer par la CRA"}</dd></div>
            {user.grade_note ? <div><dt>Note connue</dt><dd>{user.grade_note}/20</dd></div> : null}
          </dl>
          <div className="info-panel">
            <Icon name="shield" />
            <div>
              <strong>Attribution par la CRA</strong>
              <p>
                La fonction d’arbitrage et le grade ne sont pas modifiables par
                l’arbitre. Ils sont validés par la Commission. La fonction
                centrale ou assistante ne constitue pas un niveau d’autorisation.
              </p>
            </div>
          </div>
        </section>
      </div>

      <section className="panel">
        <h2>Grades et seuils connus</h2>
        <div className="grade-grid grade-grid-compact">
          {Object.entries(GRADES).map(([key, grade]) => (
            <div className={`grade-card ${user.grade === key ? "is-current" : ""}`} key={key}>
              <span className="grade-name">{grade.label}</span>
              <strong>{grade.threshold}</strong>
              <p>{grade.detail}</p>
              {user.grade === key ? <span className="current-mark">Grade actuel</span> : null}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
