import Link from "next/link";
import { redirect } from "next/navigation";
import DashboardTitle from "@/components/dashboard-title";
import Icon from "@/components/icons";
import { requireUser } from "@/lib/auth";
import { homeFor } from "@/lib/nav";

export const metadata = { title: "Compte en attente" };

export default async function PendingAccountPage() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");
  if (user.role === "candidate") redirect("/candidat");
  if (user.membership_status === "active") redirect("/arbitre");

  return (
    <>
      <DashboardTitle
        eyebrow="Validation CRA"
        title="Votre compte arbitre est en attente"
        lead="L’inscription ne confère pas automatiquement le rôle d’arbitre confirmé. La Commission doit vérifier votre situation, votre fonction et votre grade."
      />
      <div className="pending-card">
        <span className="pending-icon"><Icon name="clock" size={36} /></span>
        <h2>Que se passe-t-il maintenant ?</h2>
        <p>
          Un responsable des membres examine les comptes arbitres créés. Tant
          que votre compte n’est pas validé, les désignations, disponibilités et
          la soumission des scores restent inaccessibles.
        </p>
        <div className="steps-mini">
          <div><strong>1</strong><span>Compte créé</span></div>
          <div><strong>2</strong><span>Vérification par la CRA</span></div>
          <div><strong>3</strong><span>Fonction et grade attribués</span></div>
          <div><strong>4</strong><span>Accès à l’espace arbitre</span></div>
        </div>
        <p className="fine-print">
          Vous serez notifié dans l’application dès que la situation évolue.
          Pour toute question, ouvrez une conversation avec l’administration.
        </p>
        <div className="button-row">
          <Link className="button button-primary" href="/messages">
            Contacter la CRA
          </Link>
          <Link className="button button-outline" href="/">
            Retour au site
          </Link>
        </div>
      </div>
    </>
  );
}
