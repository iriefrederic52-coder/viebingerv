const LABELS = {
  pending: "En attente",
  confirmed: "Confirmée",
  unavailable: "Indisponible",
  replaced: "Remplacée",
  accepted: "Acceptée",
  rejected: "Refusée",
  active: "Validé",
  suspended: "Suspendu",
  draft: "Brouillon",
  published: "Publié",
  cancelled: "Annulé",
  open: "Ouvert",
  closed: "Clos",
  new: "Nouveau",
  read: "Lu",
  archived: "Archivé",
  approved: "Approuvé",
};

export default function StatusBadge({ status, label }) {
  return (
    <span className={`badge badge-${status || "neutral"}`}>
      {label || LABELS[status] || status || "—"}
    </span>
  );
}
