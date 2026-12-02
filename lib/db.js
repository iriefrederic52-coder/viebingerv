import pg from "pg";
import crypto from "node:crypto";

const { Pool, types } = pg;

// COUNT(*) renvoie normalement un bigint sous forme de chaîne. Les compteurs
// de l'application restent de petits entiers : on les convertit en nombre.
types.setTypeParser(20, (value) => Number(value));

let pool = null;

function resolveConnectionString() {
  const url =
    process.env.SUPABASE_DB_URL ||
    process.env.DATABASE_URL ||
    process.env.CRA_DATABASE_URL;
  if (!url) {
    throw new Error(
      "Base de données non configurée : renseignez SUPABASE_DB_URL (ou DATABASE_URL) dans .env.local.",
    );
  }
  return url;
}

function isLocalHost(connectionString) {
  try {
    const { hostname } = new URL(connectionString);
    return ["localhost", "127.0.0.1", "::1"].includes(hostname);
  } catch {
    return false;
  }
}

export function getPool() {
  if (pool) return pool;
  const connectionString = resolveConnectionString();
  pool = new Pool({
    connectionString,
    max: Number(process.env.PG_POOL_MAX || 3),
    ssl: isLocalHost(connectionString) ? undefined : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 15000,
    allowExitOnIdle: true,
  });
  pool.on("error", (error) => {
    console.error("Erreur de connexion PostgreSQL", error.message);
  });
  return pool;
}

function toPostgres(text) {
  let index = 0;
  return text.replace(/\?/g, () => `$${++index}`);
}

function wrap(client) {
  return {
    prepare(text) {
      const sql = toPostgres(text);
      return {
        get: async (...params) => (await client.query(sql, params)).rows[0],
        all: async (...params) => (await client.query(sql, params)).rows,
        run: async (...params) => {
          const result = await client.query(sql, params);
          return { changes: result.rowCount ?? 0, rows: result.rows };
        },
      };
    },
    query: (text, params = []) => client.query(toPostgres(text), params),
  };
}

/**
 * Accès à la base. La forme `prepare(...).get/all/run` est conservée pour
 * limiter les changements dans le code métier, mais toutes les méthodes sont
 * désormais asynchrones : `await db.prepare(...).get(...)`.
 */
export function getDb() {
  return wrap(getPool());
}

export async function query(text, params = []) {
  return getPool().query(toPostgres(text), params);
}

export async function transaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(wrap(client));
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export function nowIso() {
  return new Date().toISOString();
}

export function newId() {
  return crypto.randomUUID();
}

export async function closeDb() {
  if (pool) {
    const current = pool;
    pool = null;
    await current.end();
  }
}
