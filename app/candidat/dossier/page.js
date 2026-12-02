import Link from "next/link";
import DashboardTitle from "@/components/dashboard-title";
import Notice from "@/components/notice";
import StatusBadge from "@/components/status-badge";
import SubmitButton from "@/components/submit-button";
import Icon from "@/components/icons";
import { requireCandidate } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { saveApplicationAction } from "@/app/actions/candidate";
import { noticeFromSearchParams } from "@/lib/action-helpers";
import { formatDateTime } from "@/lib/dates";
import { APPLICATION_STATUS } from "@/lib/constants";

export const metadata = { title: "Ma candidature" };

export default async function CandidateApplicationPage({ searchParams }) {
  const user = await requireCandidate();
  const params = await searchParams;
  const { success, error } = noticeFromSearchParams(params);
  const db = getDb();
  const application = await db
    .prepare("SELECT * FROM applications WHERE user_id = ?")
    .get(user.id);
  const document = application?.document_id
    ? await db.prepare("SELECT * FROM documents WHERE id = ?").get(application.document_id)
    : null;
  const locked = application?.status === "accepted";

  const steps = [
    { key: "created", label: "Compte créé", done: true },
    { key: "submitted", label: "Dossier déposé", done: Boolean(application) },
    { key: "review", label: "Instruction par la CRA", done: Boolean(application) },
    { key: "decision", label: "Décision", done: application?.status === "accepted" || application?.status === "rejected" },
  ];

  return (
    <>
      <DashboardTitle
        eyebrow="Candidature"
        title="Mon dossier de candidature"
        lead="Votre dossier est examiné par le responsable des membres. Vous serez notifié de la décision dans l’application."
        actions={application ? <StatusBadge status={application.status} /> : null}
      />
      <Notice success={success} error={error} />

      <div className="candidate-progress">
        {steps.map((step, index) => (
          <div className={`progress-step ${step.done ? "is-done" : ""}`} key={step.key}>
            <span className="progress-number">{step.done ? "✓" : index + 1}</span>
            <span>{step.label}</span>
          </div>
        ))}
      </div>

      {application ? (
        <div className="panel dossier-summary">
          <div>
            <span className="eyebrow">Statut actuel</span>
            <h2>{APPLICATION_STATUS[application.status]}</h2>
            <p>Déposé le {formatDateTime(application.created_at)} · Mis à jour le {formatDateTime(application.updated_at)}</p>
          </div>
          {application.review_note ? (
            <div className="review-note">
              <strong>Note de la CRA</strong>
              <p>{application.review_note}</p>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="form-card panel">
        <h2>{application ? "Modifier ma candidature" : "Déposer ma candidature"}</h2>
        {locked ? (
          <div className="locked-panel">
            <Icon name="shield" />
            <div>
              <strong>Votre candidature est acceptée</strong>
              <p>
                Le dossier ne peut plus être modifié. La CRA vous communiquera
                la suite du parcours. Utilisez la messagerie pour toute question.
              </p>
              <Link className="button button-outline button-small" href="/messages">Contacter la CRA</Link>
            </div>
          </div>
        ) : (
          <>
            <p className="form-intro">
              Expliquez votre motivation et, si vous le souhaitez, votre
              expérience. Vous pouvez joindre un document PDF ou une image
              (5 Mo maximum). Ce document reste privé et n’est accessible qu’à
              vous et aux administrateurs habilités.
            </p>
            <form action={saveApplicationAction} className="form-stack" encType="multipart/form-data">
              <input type="hidden" name="_csrf" value={user.csrf_token} />
              <input type="hidden" name="_return" value="/candidat/dossier" />
              <div className="field">
                <label htmlFor="motivation">Motivation *</label>
                <textarea id="motivation" name="motivation" required minLength={50} maxLength={4000} rows={8} defaultValue={application?.motivation || ""} />
                <span className="field-hint">50 à 4 000 caractères.</span>
              </div>
              <div className="field">
                <label htmlFor="experience">Expérience ou parcours</label>
                <textarea id="experience" name="experience" maxLength={2500} rows={5} defaultValue={application?.experience || ""} />
              </div>
              <div className="field">
                <label htmlFor="document">Document justificatif</label>
                <input id="document" name="document" type="file" accept="application/pdf,image/jpeg,image/png" />
                <span className="field-hint">PDF, JPEG ou PNG · 5 Mo maximum.</span>
                {document ? (
                  <a className="file-chip" href={`/api/documents/${document.id}`}>
                    <Icon name="file" size={16} /> {document.original_name}
                  </a>
                ) : null}
              </div>
              <SubmitButton pendingLabel="Enregistrement…">
                {application ? "Mettre à jour ma candidature" : "Déposer ma candidature"}
              </SubmitButton>
            </form>
          </>
        )}
      </div>
    </>
  );
}
