export const ADMIN_PERMISSIONS = {
  super_admin: ["*"],
  designations: [
    "designations:read",
    "designations:write",
    "designations:publish",
    "scores:read",
    "scores:review",
    "referees:read",
    "messages:referee",
    "messages:read",
  ],
  communication: [
    "publications:read",
    "publications:write",
    "contact:read",
    "contact:write",
    "messages:general",
    "messages:read",
  ],
  members: [
    "members:read",
    "members:write",
    "applications:read",
    "applications:review",
    "referees:read",
    "messages:candidate",
    "messages:referee",
    "messages:read",
  ],
};

export function isAdmin(user) {
  return Boolean(
    user && user.role === "admin" && ADMIN_PERMISSIONS[user.admin_role],
  );
}

export function can(user, permission) {
  if (!isAdmin(user)) return false;
  const permissions = ADMIN_PERMISSIONS[user.admin_role] || [];
  return permissions.includes("*") || permissions.includes(permission);
}

export function canAny(user, permissions) {
  return permissions.some((permission) => can(user, permission));
}

export function canAccessConversation(user, category) {
  if (!isAdmin(user)) return false;
  if (user.admin_role === "super_admin") return true;
  if (category === "general") return can(user, "messages:general");
  if (category === "candidate") return can(user, "messages:candidate");
  if (category === "referee") return can(user, "messages:referee");
  return false;
}

export function adminNavigation(user) {
  return ["designations", "scores", "applications", "members", "messages", "publications", "contact", "audit"].filter(
    (key) => permissionForKey(user, key),
  );
}

const KEY_PERMISSIONS = {
  designations: "designations:read",
  scores: "scores:read",
  applications: "applications:read",
  members: "members:read",
  messages: "messages:read",
  publications: "publications:read",
  contact: "contact:read",
  audit: "audit:read",
};

export function permissionForKey(user, key) {
  return can(user, KEY_PERMISSIONS[key]);
}
