import { ADMIN_NAV, CANDIDATE_NAV, REFEREE_NAV } from "@/lib/constants";
import { can } from "@/lib/permissions";

export function navigationFor(user) {
  if (user.role === "admin") {
    return ADMIN_NAV.filter((item) => !item.permission || can(user, item.permission)).map(
      ({ href, label }) => ({ href, label }),
    );
  }
  if (user.role === "candidate") return CANDIDATE_NAV;
  if (user.membership_status !== "active") {
    return [
      { href: "/compte-en-attente", label: "Mon compte" },
      { href: "/messages", label: "Messages" },
      { href: "/notifications", label: "Notifications" },
      { href: "/parametres", label: "Paramètres" },
    ];
  }
  return REFEREE_NAV;
}

export function homeFor(user) {
  if (user.role === "admin") return "/admin";
  if (user.role === "candidate") return "/candidat";
  if (user.membership_status === "active") return "/arbitre";
  return "/compte-en-attente";
}

export function publicMobileTabs() {
  return [
    { href: "/", label: "Accueil", icon: "home", exact: true },
    { href: "/la-cra", label: "La CRA", icon: "shield" },
    { href: "/actualites", label: "Actualités", icon: "news" },
    {
      href: "/espace",
      label: "Espace",
      icon: "user",
      match: ["/espace", "/login", "/register"],
    },
    { href: "/contact", label: "Contact", icon: "mail" },
  ];
}

export function mobileTabsFor(user, unread = 0) {
  const alerts = {
    href: "/notifications",
    label: "Alertes",
    icon: "bell",
    badge: unread,
  };
  const home = { href: "/admin", label: "Accueil", icon: "home", exact: true };

  if (user.role === "admin") {
    const messages = { href: "/admin/messages", label: "Messages", icon: "mail" };
    if (user.admin_role === "designations") {
      return [
        { ...home },
        { href: "/admin/designations", label: "Matchs", icon: "whistle" },
        { href: "/admin/scores", label: "Scores", icon: "trophy" },
        messages,
        alerts,
      ];
    }
    if (user.admin_role === "communication") {
      return [
        { ...home },
        { href: "/admin/publications", label: "Publier", icon: "news" },
        { href: "/admin/contact", label: "Contact", icon: "mail" },
        messages,
        alerts,
      ];
    }
    if (user.admin_role === "members") {
      return [
        { ...home },
        { href: "/admin/candidatures", label: "Candid.", icon: "file" },
        { href: "/admin/membres", label: "Membres", icon: "users" },
        messages,
        alerts,
      ];
    }
    return [
      { ...home },
      { href: "/admin/designations", label: "Matchs", icon: "whistle" },
      { href: "/admin/membres", label: "Membres", icon: "users" },
      messages,
      alerts,
    ];
  }

  if (user.role === "candidate") {
    return [
      { href: "/candidat", label: "Accueil", icon: "home", exact: true },
      { href: "/candidat/dossier", label: "Dossier", icon: "file" },
      alerts,
      { href: "/messages", label: "Messages", icon: "mail" },
      { href: "/parametres", label: "Compte", icon: "settings" },
    ];
  }

  if (user.membership_status !== "active") {
    return [
      {
        href: "/compte-en-attente",
        label: "Mon compte",
        icon: "user",
        exact: true,
      },
      alerts,
      { href: "/messages", label: "Messages", icon: "mail" },
      { href: "/parametres", label: "Réglages", icon: "settings" },
    ];
  }

  return [
    { href: "/arbitre", label: "Accueil", icon: "home", exact: true },
    { href: "/arbitre/designations", label: "Matchs", icon: "whistle" },
    alerts,
    { href: "/messages", label: "Messages", icon: "mail" },
    { href: "/arbitre/profil", label: "Profil", icon: "user" },
  ];
}
