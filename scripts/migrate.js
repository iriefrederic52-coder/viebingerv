/**
 * Applique le schéma PostgreSQL (db/schema.sql) et vérifie les tables.
 * Usage : npm run db:migrate
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getPool, closeDb } from "../lib/db.js";

try {
  process.loadEnvFile?.(".env.local");
} catch {
  // Pas de .env.local : on tente .env.
}
try {
  process.loadEnvFile?.();
} catch {
  // Aucun fichier .env : les variables doivent venir de l'environnement.
}

const here = path.dirname(fileURLToPath(import.meta.url));

try {
  const schema = await fs.readFile(path.join(here, "..", "db", "schema.sql"), "utf8");
  const pool = getPool();
  await pool.query(schema);
  const { rows } = await pool.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`,
  );
  console.log("Schéma PostgreSQL appliqué.");
  console.log(`Tables (${rows.length}) : ${rows.map((row) => row.table_name).join(", ")}`);
} catch (error) {
  console.error(`Migration impossible : ${error.message}`);
  process.exitCode = 1;
} finally {
  await closeDb();
}
