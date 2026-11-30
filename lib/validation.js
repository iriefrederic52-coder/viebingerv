export class ActionError extends Error {
  constructor(message) {
    super(message);
    this.name = "ActionError";
  }
}

export function text(value, { min = 1, max = 5000, label = "Ce champ" } = {}) {
  const clean = typeof value === "string" ? value.trim() : "";
  if (clean.length < min) {
    throw new ActionError(
      min === 1 ? `${label} est obligatoire.` : `${label} doit contenir au moins ${min} caractères.`,
    );
  }
  if (clean.length > max) {
    throw new ActionError(`${label} ne peut pas dépasser ${max} caractères.`);
  }
  return clean;
}

export function optionalText(value, { max = 5000, label = "Ce champ" } = {}) {
  const clean = typeof value === "string" ? value.trim() : "";
  if (!clean) return null;
  if (clean.length > max) {
    throw new ActionError(`${label} ne peut pas dépasser ${max} caractères.`);
  }
  return clean;
}

export function email(value) {
  const clean = text(value, { max: 254, label: "L’adresse e-mail" }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    throw new ActionError("L’adresse e-mail n’est pas valide.");
  }
  return clean;
}

export function phone(value) {
  const clean = optionalText(value, { max: 30, label: "Le téléphone" });
  if (!clean) return null;
  if (!/^[+0-9 ().-]{6,30}$/.test(clean)) {
    throw new ActionError("Le numéro de téléphone n’est pas valide.");
  }
  return clean;
}

export function password(value) {
  if (typeof value !== "string" || value.length < 10) {
    throw new ActionError("Le mot de passe doit contenir au moins 10 caractères.");
  }
  if (value.length > 200) {
    throw new ActionError("Le mot de passe est trop long.");
  }
  if (!/[a-zA-Z]/.test(value) || !/[0-9]/.test(value)) {
    throw new ActionError("Le mot de passe doit contenir au moins une lettre et un chiffre.");
  }
  return value;
}

export function day(value, label = "La date") {
  const clean = text(value, { min: 10, max: 10, label });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    throw new ActionError(`${label} n’est pas valide.`);
  }
  return clean;
}

export function integerInRange(value, min, max, label) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new ActionError(`${label} doit être un nombre entier entre ${min} et ${max}.`);
  }
  return parsed;
}

export function choice(value, allowed, label = "La valeur") {
  const clean = typeof value === "string" ? value : "";
  if (!allowed.includes(clean)) {
    throw new ActionError(`${label} n’est pas valide.`);
  }
  return clean;
}

export function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export function safePath(value, fallback = "/") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  if (value.includes("\n") || value.includes("\r")) return fallback;
  return value;
}

export function bool(value) {
  return value === "on" || value === "true" || value === "1";
}
