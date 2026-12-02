import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import SubmitButton from "@/components/submit-button";
import EmptyState from "@/components/empty-state";
import StatusBadge from "@/components/status-badge";
import Icon from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listMembers } from "@/lib/admin-data";
import { setAdminRoleAction, updateMemberAction } from "@/app/actions/admin";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";
import {
  ACCOUNT_ROLES,
  ADMIN_ROLES,
  GRADES,
  MEMBERSHIP_STATUS,
  REFEREE_FUNCTIONS,
} from "@/lib/constants";

export const metadata = { title: "Membres" };

const ROLE_FILTERS = [
  { key: "", label: "Tous" },
  { key: "referee", label: "Arbitres" },
  { key: "candidate", label: "Candidats" },
  { key: "admin", label: "Administration" },
];

const STATUS_FILTERS = [
  { key: "", label: "Tous statuts" },
  { key: "pending", label: "En attente" },
  { key: "active", label: "Validés" },
  { key: "suspended", label: "Suspendus" },
];

export default async function AdminMembersPage({ searchParams }) {
  const user = await requireAdmin("members:read");
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const role = ROLE_FILTERS.some((item) => item.key === params.role)
    ? params.role
    : "";
  const status = STATUS_FILTERS.some((item) => item.key === params.statut)
    ? params.statut
    : "";
  const search = typeof params.q === "string" ? params.q.slice(0, 80) : "";
  const members = await listMembers({ role: role || null, status: status || null, search: search || null });
  const writable = can(user, "members:write");
  const isSuperAdmin = user.admin_role === "super_admin";

  return (
    <>
      <DashboardTitle
        eyebrow="Membres"
        title="Comptes et validation"
        lead="Un compte arbitre n’est opérationnel qu’après validation par la CRA, avec une fonction et un grade attribués explicitement. Un candidat ne reçoit jamais ces attributs par sa seule inscription."
      />
      <Notice success={success} error={error} />

      <section className="panel">
        <form className="compact-form" method="get">
          <div className="field">
            <label htmlFor="member-role">Rôle du compte</label>
            <select id="member-role" name="role" defaultValue={role}>
              {ROLE_FILTERS.map((item) => (
                <option key={item.key || "all"} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="member-status">Statut</label>
            <select id="member-status" name="statut" defaultValue={status}>
              {STATUS_FILTERS.map((item) => (
                <option key={item.key || "all"} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="member-search">Recherche</label>
            <input id="member-search" name="q" defaultValue={search} placeholder="Nom ou e-mail" />
          </div>
          <button className="button button-outline button-small" type="submit">
            Filtrer
          </button>
        </form>
      </section>

      {members.length ? (
        <div className="admin-grid">
          {members.map((member) => (
            <section className="panel" key={member.id}>
              <div className="panel-head">
                <div>
                  <h2>
                    {member.first_name} {member.last_name}
                  </h2>
                  <p className="fine-print">{member.email}</p>
                </div>
                <div className="data-row-actions">
                  <span className="role-chip">{ACCOUNT_ROLES[member.role] || member.role}</span>
                  {member.role === "admin" && member.admin_role ? (
                    <span className="role-chip">{ADMIN_ROLES[member.admin_role]}</span>
                  ) : null}
                  {member.role !== "admin" ? (
                    <StatusBadge status={member.membership_status} />
                  ) : null}
                </div>
              </div>

              <dl className="detail-list">
                <div>
                  <dt>Téléphone</dt>
                  <dd>{member.phone || "—"}</dd>
                </div>
                <div>
                  <dt>Inscription</dt>
                  <dd>{formatDateTime(member.created_at)}</dd>
                </div>
                <div>
                  <dt>Dernière connexion</dt>
                  <dd>{member.last_login_at ? formatDateTime(member.last_login_at) : "—"}</dd>
                </div>
                {member.role === "referee" ? (
                  <>
                    <div>
                      <dt>Fonction</dt>
                      <dd>{member.referee_function ? REFEREE_FUNCTIONS[member.referee_function] : "Non attribuée"}</dd>
                    </div>
                    <div>
                      <dt>Grade</dt>
                      <dd>{member.grade ? GRADES[member.grade].label : "Non attribué"}</dd>
                    </div>
                    {typeof member.grade_note === "number" ? (
                      <div>
                        <dt>Note de référence</dt>
                        <dd>{member.grade_note.toString().replace(".", ",")} / 20</dd>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </dl>

              {member.role === "referee" && writable ? (
                <form action={updateMemberAction} className="admin-form">
                  <input type="hidden" name="_csrf" value={user.csrf_token} />
                  <input type="hidden" name="_return" value="/admin/membres?role=referee" />
                  <input type="hidden" name="user_id" value={member.id} />
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor={`status-${member.id}`}>Statut du compte</label>
                      <select
                        id={`status-${member.id}`}
                        name="membership_status"
                        defaultValue={member.membership_status}
                        required
                      >
                        {Object.entries(MEMBERSHIP_STATUS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor={`function-${member.id}`}>Fonction (CRA)</label>
                      <select
                        id={`function-${member.id}`}
                        name="referee_function"
                        defaultValue={member.referee_function || ""}
                      >
                        <option value="">Non attribuée</option>
                        {Object.entries(REFEREE_FUNCTIONS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor={`grade-${member.id}`}>Grade (CRA)</label>
                      <select id={`grade-${member.id}`} name="grade" defaultValue={member.grade || ""}>
                        <option value="">Non attribué</option>
                        {Object.entries(GRADES).map(([value, grade]) => (
                          <option key={value} value={value}>
                            {grade.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor={`note-${member.id}`}>Note (0 à 20)</label>
                      <input
                        id={`note-${member.id}`}
                        name="grade_note"
                        inputMode="decimal"
                        defaultValue={
                          typeof member.grade_note === "number" ? member.grade_note : ""
                        }
                        placeholder="14,5"
                      />
                    </div>
                  </div>
                  <p className="admin-note">
                    Pour valider un compte arbitre, une fonction et un grade sont
                    obligatoires. Le seuil régional est de 14,5/20, le seuil de
                    Ligue de 15,5/20. Le grade fédéral relève de l’examen de la
                    FIF sur deux ans.
                  </p>
                  <SubmitButton pendingLabel="Mise à jour…">
                    Enregistrer la situation du compte
                  </SubmitButton>
                </form>
              ) : null}

              {member.role === "candidate" ? (
                <p className="fine-print">
                  <Link className="text-link" href="/admin/candidatures">
                    Consulter les candidatures
                  </Link>
                </p>
              ) : null}

              {isSuperAdmin && member.role !== "admin" ? (
                <details className="inline-details">
                  <summary>Accorder un accès administratif</summary>
                  <div className="details-body">
                    <form action={setAdminRoleAction} className="compact-form">
                      <input type="hidden" name="_csrf" value={user.csrf_token} />
                      <input type="hidden" name="_return" value="/admin/membres" />
                      <input type="hidden" name="user_id" value={member.id} />
                      <div className="field">
                        <label htmlFor={`admin-role-${member.id}`}>Rôle administratif</label>
                        <select id={`admin-role-${member.id}`} name="admin_role" required>
                          {Object.entries(ADMIN_ROLES).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <SubmitButton
                        className="button button-dark button-small"
                        pendingLabel="Attribution…"
                        confirm="Accorder un accès administratif à ce compte ?"
                      >
                        Attribuer
                      </SubmitButton>
                    </form>
                  </div>
                </details>
              ) : null}
            </section>
          ))}
        </div>
      ) : (
        <EmptyState title="Aucun compte">
          Aucun compte ne correspond à ces filtres. Les inscriptions créées
          depuis le site public apparaissent ici.
        </EmptyState>
      )}

      <div className="rules-panel">
        <h2>Attribution des rôles</h2>
        <ul>
          <li>Seul le super-administrateur peut accorder un rôle administratif.</li>
          <li>Les permissions de chaque rôle sont contrôlées côté serveur.</li>
          <li>Une fonction ou un grade n’est jamais choisi par l’arbitre lui-même.</li>
          <li>Les changements de statut sont notifiés à la personne concernée.</li>
        </ul>
      </div>

      <p className="fine-print">
        <Icon name="shield" size={14} /> Les mots de passe ne sont jamais
        affichés ni transmis. Un membre peut les modifier depuis « Paramètres ».
      </p>
    </>
  );
}
