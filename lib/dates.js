const TIME_ZONE = "Africa/Abidjan";
const LOCALE = "fr-FR";

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  dateStyle: "long",
  timeStyle: "short",
});

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  dateStyle: "long",
});

const shortDateFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateTimeFormatter.format(date);
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter.format(date);
}

export function formatDateShort(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return shortDateFormatter.format(date);
}

export function formatDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function formatDateTimeInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

export function dayInAbidjan(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function addDaysToDay(day, amount) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function dayToDate(day) {
  return new Date(`${day}T00:00:00Z`);
}

export function parseLocalDateTime(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function hoursUntil(value, from = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return NaN;
  return (date.getTime() - from.getTime()) / 36e5;
}

export function daysUntil(value, from = new Date()) {
  return hoursUntil(value, from) / 24;
}

export function isPast(value) {
  return new Date(value).getTime() < Date.now();
}

export function canSetAvailability(day, today = dayInAbidjan()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  return day >= addDaysToDay(today, 7);
}

export function availabilityDeadline(matchDate) {
  return addDaysToDay(matchDate, -7);
}

export function isOrdinaryUnavailabilityAllowed(kickoffAt) {
  return hoursUntil(kickoffAt) >= 48;
}

export function isUrgentUnavailabilityAllowed(kickoffAt) {
  const hours = hoursUntil(kickoffAt);
  return hours > 0 && hours < 48;
}

export function relativeDeadline(value) {
  const hours = hoursUntil(value);
  if (Number.isNaN(hours)) return "";
  if (hours <= 0) return "Échéance dépassée";
  if (hours < 48) {
    const rounded = Math.max(1, Math.round(hours));
    return `Dans ${rounded} h`;
  }
  const days = Math.ceil(hours / 24);
  return `Dans ${days} jour${days > 1 ? "s" : ""}`;
}

export function monthLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    month: "long",
    year: "numeric",
  }).format(date);
}
