/**
 * Crée les rappels internes à J-3 pour les désignations sans réponse.
 * À exécuter par un planificateur (cron, tâche planifiée Windows, etc.).
 * Usage : npm run reminders
 */
import { createReminders } from "../lib/notifications.js";
import { closeDb } from "../lib/db.js";

try {
  process.loadEnvFile?.(".env.local");
} catch {
  // Pas de .env.local : on tente .env.
}
try {
  process.loadEnvFile?.();
} catch {
  // Pas de .env : valeurs par défaut.
}

try {
  const result = await createReminders();
  console.log(
    `Rappels traités : ${result.inspected} désignation(s) inspectée(s), ${result.created} rappel(s) créé(s).`,
  );
  console.log(
    "Rappel : ces notifications sont internes. Aucun e-mail ou SMS externe n'est envoyé.",
  );
} catch (error) {
  console.error(`Erreur lors de la création des rappels : ${error.message}`);
  process.exitCode = 1;
} finally {
  await closeDb();
}
