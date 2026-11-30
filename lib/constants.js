export const SITE = {
  name: "Commission Régionale des Arbitres de Bingerville",
  shortName: "CRA Bingerville",
  slogan: "À Nous l’Excellence",
  description:
    "La plateforme officielle de la Commission Régionale des Arbitres de Bingerville : informations, candidatures, désignations et suivi des arbitres.",
};

export const REFEREE_FUNCTIONS = {
  central: "Arbitre central",
  assistant: "Arbitre assistant",
};

export const GRADES = {
  regional: {
    label: "Régional",
    threshold: "Note minimale : 14,5/20",
    detail: "Grade régional selon le seuil communiqué par la CRA.",
  },
  ligue: {
    label: "Ligue",
    threshold: "Note minimale : 15,5/20",
    detail: "Grade de Ligue selon le seuil communiqué par la CRA.",
  },
  federal: {
    label: "Fédéral",
    threshold: "Examen de la FIF sur deux ans",
    detail:
      "Grade fédéral obtenu après l’examen de la FIF organisé sur deux ans. Aucun seuil chiffré n’est publié à ce jour.",
  },
};

export const ADMIN_ROLES = {
  super_admin: "Super-administrateur",
  designations: "Responsable des désignations",
  communication: "Responsable de la communication",
  members: "Responsable des membres",
};

export const ACCOUNT_ROLES = {
  candidate: "Candidat",
  referee: "Arbitre",
  admin: "Administration",
};

export const DESIGNATION_STATUS = {
  pending: "En attente",
  confirmed: "Confirmée",
  unavailable: "Indisponible",
  replaced: "Remplacée",
};

export const APPLICATION_STATUS = {
  pending: "En attente",
  accepted: "Acceptée",
  rejected: "Refusée",
};

export const MEMBERSHIP_STATUS = {
  pending: "En attente de validation",
  active: "Validé",
  suspended: "Suspendu",
};

export const NOTIFICATION_LABELS = {
  designation: "Désignation",
  reminder: "Rappel",
  message: "Message",
  account: "Compte",
  application: "Candidature",
  score: "Score",
  system: "Information",
};

export const PUBLIC_NAV = [
  { href: "/la-cra", label: "La CRA" },
  { href: "/activites", label: "Activités" },
  { href: "/actualites", label: "Actualités" },
  { href: "/evenements", label: "Événements" },
  { href: "/resultats", label: "Résultats" },
  { href: "/galerie", label: "Galerie" },
  { href: "/contact", label: "Contact" },
];

export const REFEREE_NAV = [
  { href: "/arbitre", label: "Tableau de bord" },
  { href: "/arbitre/designations", label: "Désignations" },
  { href: "/arbitre/disponibilites", label: "Disponibilités" },
  { href: "/arbitre/emploi-du-temps", label: "Emploi du temps" },
  { href: "/arbitre/historique", label: "Historique" },
  { href: "/annonces", label: "Annonces" },
  { href: "/messages", label: "Messages" },
  { href: "/arbitre/profil", label: "Profil" },
  { href: "/parametres", label: "Paramètres" },
];

export const CANDIDATE_NAV = [
  { href: "/candidat", label: "Mon dossier" },
  { href: "/candidat/dossier", label: "Candidature" },
  { href: "/annonces", label: "Annonces" },
  { href: "/messages", label: "Messages" },
  { href: "/parametres", label: "Paramètres" },
];

export const ADMIN_NAV = [
  { href: "/admin", label: "Tableau de bord", permission: null },
  {
    href: "/admin/designations",
    label: "Désignations",
    permission: "designations:read",
  },
  { href: "/admin/scores", label: "Scores", permission: "scores:read" },
  {
    href: "/admin/candidatures",
    label: "Candidatures",
    permission: "applications:read",
  },
  { href: "/admin/membres", label: "Membres", permission: "members:read" },
  { href: "/admin/messages", label: "Messages", permission: "messages:read" },
  {
    href: "/admin/publications",
    label: "Publications",
    permission: "publications:read",
  },
  { href: "/admin/contact", label: "Contact", permission: "contact:read" },
  { href: "/admin/journal", label: "Journal", permission: "audit:read" },
  { href: "/parametres", label: "Paramètres", permission: null },
];
