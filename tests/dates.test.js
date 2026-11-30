import test from "node:test";
import assert from "node:assert/strict";
import {
  addDaysToDay,
  availabilityDeadline,
  canSetAvailability,
  dayInAbidjan,
  formatDate,
  formatDateTime,
  hoursUntil,
  isOrdinaryUnavailabilityAllowed,
  isPast,
  isUrgentUnavailabilityAllowed,
  parseLocalDateTime,
  relativeDeadline,
} from "../lib/dates.js";

const TODAY = "2026-11-30";

function isoInHours(hours) {
  return new Date(Date.now() + hours * 36e5).toISOString();
}

test("les disponibilités se ferment à J-7", () => {
  assert.equal(addDaysToDay(TODAY, 7), "2026-12-07");
  assert.equal(canSetAvailability("2026-12-07", TODAY), true);
  assert.equal(canSetAvailability("2026-12-08", TODAY), true);
  assert.equal(canSetAvailability("2026-12-06", TODAY), false);
  assert.equal(canSetAvailability("demain", TODAY), false);
});

test("l'échéance de disponibilité est fixée à J-7", () => {
  assert.equal(availabilityDeadline("2026-12-14"), "2026-12-07");
  assert.equal(availabilityDeadline("2027-01-04"), "2026-12-28");
});

test("l'indisponibilité ordinaire est possible jusqu'à 48 h avant", () => {
  assert.equal(isOrdinaryUnavailabilityAllowed(isoInHours(72)), true);
  assert.equal(isOrdinaryUnavailabilityAllowed(isoInHours(49)), true);
  assert.equal(isOrdinaryUnavailabilityAllowed(isoInHours(47)), false);
  assert.equal(isOrdinaryUnavailabilityAllowed(isoInHours(24)), false);
});

test("l'urgence n'est possible que dans les 48 h précédant le match", () => {
  assert.equal(isUrgentUnavailabilityAllowed(isoInHours(47)), true);
  assert.equal(isUrgentUnavailabilityAllowed(isoInHours(1)), true);
  assert.equal(isUrgentUnavailabilityAllowed(isoInHours(48)), false);
  assert.equal(isUrgentUnavailabilityAllowed(isoInHours(72)), false);
  assert.equal(isUrgentUnavailabilityAllowed(isoInHours(-1)), false);
});

test("les dates locales sont analysées en UTC (Abidjan)", () => {
  const parsed = parseLocalDateTime("2026-11-30T10:00");
  assert.ok(parsed instanceof Date);
  assert.equal(parsed.toISOString(), "2026-11-30T10:00:00.000Z");
  assert.equal(parseLocalDateTime("30/11/2026 10:00"), null);
  assert.equal(parseLocalDateTime(""), null);
  assert.equal(parseLocalDateTime(null), null);
});

test("les affichages utilisent le fuseau d'Abidjan", () => {
  assert.match(dayInAbidjan(new Date("2026-11-30T23:30:00Z")), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(formatDateTime("2026-11-30T10:00:00Z"), "30 novembre 2026 à 10:00");
  assert.equal(formatDate("2026-11-30T10:00:00Z"), "30 novembre 2026");
  assert.equal(formatDateTime(null), "—");
  assert.equal(formatDateTime("pas une date"), "—");
});

test("les délais relatifs restent lisibles", () => {
  assert.equal(hoursUntil(isoInHours(5)) > 4.9, true);
  assert.match(relativeDeadline(isoInHours(5)), /^Dans \d+ h$/);
  assert.match(relativeDeadline(isoInHours(72)), /^Dans 3 jours$/);
  assert.equal(relativeDeadline(isoInHours(-1)), "Échéance dépassée");
  assert.equal(isPast(isoInHours(-1)), true);
  assert.equal(isPast(isoInHours(1)), false);
});
/* je veux vous dire de rester tranquille, je ne suis pas un humain, je suis un programme informatique conçu pour vous aider avec vos questions et tâches. Je n'ai pas de sentiments ni de conscience, donc je ne peux pas être stressé ou inquiet. Mon objectif est de fournir des réponses précises et utiles à vos demandes.*/