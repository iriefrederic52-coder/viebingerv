/**
 * Crée le premier compte super-administrateur.
 *
 * Usage interactif :
 *   npm run admin:create
 *
 * Usage non interactif :
 *   node scripts/create-admin.js --email=... --password=... \
 *     --first-name=... --last-name=... [--role=super_admin] [--force]
 *
 * Aucun compte administrateur n'est créé automatiquement par l'application.
 */
import readline from "node:readline/promises";
import { Writable } from "node:stream";
import { stdin as input, stdout as output } from "node:process";
import { getDb, closeDb, newId, nowIso } from "../lib/db.js";
import { hashPassword } from "../lib/password.js";
import {
  email as validateEmail,
  password as validatePassword,
  text as validateName,
} from "../lib/validation.js";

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

const ADMIN_ROLES = ["super_admin", "designations", "communication", "members"];

function parseArgs(argv) {
  const args = {};
  for (const entry of argv.slice(2)) {
    if (!entry.startsWith("--")) continue;
    const [key, ...rest] = entry.slice(2).split("=");
    args[key] = rest.length ? rest.join("=") : true;
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv);
  const interactive = Boolean(input.isTTY);
  const mutedOutput = new Writable({
    write(chunk, encoding, callback) {
      if (!mutedOutput.muted) output.write(chunk, encoding);
      callback();
    },
  });
  const rl = readline.createInterface({
    input,
    output: interactive ? mutedOutput : output,
    terminal: interactive,
  });
  const askHidden = async (question) => {
    if (!interactive) return rl.question(question);
    mutedOutput.muted = true;
    output.write(question);
    const answer = await rl.question("");
    mutedOutput.muted = false;
    output.write("\n");
    return answer;
  };
  try {
    const email = args.email || (await rl.question("Adresse e-mail : "));
    const firstName = args["first-name"] || (await rl.question("Prénom : "));
    const lastName = args["last-name"] || (await rl.question("Nom : "));
    let password = args.password;
    if (!password) {
      password = await askHidden("Mot de passe (10 caractères minimum) : ");
      const confirmation = await askHidden("Confirmer le mot de passe : ");
      if (password !== confirmation) {
        throw new Error("Les deux mots de passe ne correspondent pas.");
      }
    }
    const adminRole = args.role || "super_admin";
    if (!ADMIN_ROLES.includes(adminRole)) {
      throw new Error(`Rôle invalide. Valeurs acceptées : ${ADMIN_ROLES.join(", ")}`);
    }

    const cleanEmail = validateEmail(email);
    const cleanPassword = validatePassword(password);
    const cleanFirstName = validateName(firstName, { max: 80, label: "Le prénom" });
    const cleanLastName = validateName(lastName, { max: 80, label: "Le nom" });

    const db = getDb();
    const existing = await db
      .prepare("SELECT id, role FROM users WHERE lower(email) = lower(?)")
      .get(cleanEmail);
    const now = nowIso();

    if (existing) {
      if (!args.force) {
        throw new Error(
          "Un compte existe déjà avec cette adresse. Utilisez --force pour réinitialiser son mot de passe et son rôle.",
        );
      }
      await db.prepare(
        `UPDATE users SET password_hash = ?, first_name = ?, last_name = ?,
           role = 'admin', admin_role = ?, membership_status = 'active',
           updated_at = ? WHERE id = ?`,
      ).run(
        hashPassword(cleanPassword),
        cleanFirstName,
        cleanLastName,
        adminRole,
        now,
        existing.id,
      );
      await db.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id);
      await db.prepare(
        `INSERT INTO audit_logs (actor_id, action, object_type, object_id, details, created_at)
         VALUES (?, 'admin.bootstrap', 'user', ?, ?, ?)`,
      ).run(existing.id, existing.id, JSON.stringify({ adminRole, mode: "update" }), now);
      console.log(`Compte administrateur mis à jour : ${cleanEmail} (${adminRole}).`);
    } else {
      const id = newId();
      await db.prepare(
        `INSERT INTO users
         (id, email, password_hash, first_name, last_name, phone, role, admin_role,
          membership_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, NULL, 'admin', ?, 'active', ?, ?)`,
      ).run(
        id,
        cleanEmail,
        hashPassword(cleanPassword),
        cleanFirstName,
        cleanLastName,
        adminRole,
        now,
        now,
      );
      await db.prepare(
        `INSERT INTO audit_logs (actor_id, action, object_type, object_id, details, created_at)
         VALUES (?, 'admin.bootstrap', 'user', ?, ?, ?)`,
      ).run(id, id, JSON.stringify({ adminRole, mode: "create" }), now);
      console.log(`Compte administrateur créé : ${cleanEmail} (${adminRole}).`);
    }
  } finally {
    rl.close();
    await closeDb();
  }
}

main().catch(async (error) => {
  console.error(`Erreur : ${error.message}`);
  await closeDb();
  process.exitCode = 1;
});
