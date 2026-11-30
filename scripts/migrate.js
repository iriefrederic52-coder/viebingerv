/**
 * Initialise la base SQLite et vérifie le schéma.
 * Usage : npm run db:migrate
 */
import { getDb, closeDb } from "../lib/db.js";

try {
  process.loadEnvFile?.();
} catch {
  // Aucun fichier .env : les valeurs par défaut s'appliquent.
}

const db = getDb();
const tables = db
  .prepare(
    `SELECT name FROM sqlite_master
     WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
     ORDER BY name`,
  )
  .all();

console.log("Base de données initialisée.");
console.log(`Chemin : ${process.env.CRA_DB_PATH || "./data/cra.sqlite"}`);
console.log(`Tables (${tables.length}) : ${tables.map((row) => row.name).join(", ")}`);
closeDb();
