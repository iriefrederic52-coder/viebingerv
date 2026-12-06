/**
 * Jeu de contenu de démonstration.
 *
 * Usage :
 *   npm run demo:seed     (crée ou met à jour le contenu de démonstration)
 *   npm run demo:clean    (supprime tout le contenu de démonstration)
 *
 * Toutes les lignes créées ont un identifiant préfixé par « demo- » ; le
 * nettoyage ne touche donc jamais les données réelles. Aucun compte réel
 * n'est modifié : le contenu est rattaché à un super-administrateur existant.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import pg from "pg";
import { hashPassword } from "../lib/password.js";

try {
  process.loadEnvFile?.(".env.local");
} catch {
  // Variables fournies par l'environnement.
}

const clean = process.argv.includes("--clean");
const DEMO_PREFIX = "demo-";

const pool = new pg.Pool({
  connectionString: process.env.SUPABASE_DB_URL,
  ssl: { rejectUnauthorized: false },
  max: 2,
});

const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.SUPABASE_STORAGE_BUCKET || "documents";

const now = Date.now();
const day = 24 * 60 * 60 * 1000;
const iso = (offsetDays, hour = 12) => {
  const d = new Date(now + offsetDays * day);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
};
const nowIso = () => new Date().toISOString();

async function storageObject(objectPath, body, contentType) {
  const response = await fetch(`${url}/storage/v1/object/${bucket}/${objectPath}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      apikey: key,
      "Content-Type": contentType,
      "x-upsert": "true",
    },
    body,
  });
  if (!response.ok) {
    throw new Error(`Storage ${response.status} : ${(await response.text()).slice(0, 200)}`);
  }
}

async function removeStorageObject(objectPath) {
  await fetch(`${url}/storage/v1/object/${bucket}/${objectPath}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${key}`, apikey: key },
  }).catch(() => {});
}

async function seed() {
  const { rows } = await pool.query(
    `SELECT id FROM users WHERE role = 'admin' AND admin_role = 'super_admin' ORDER BY created_at LIMIT 1`,
  );
  if (!rows.length) {
    throw new Error("Aucun super-administrateur : créez-en un avec « npm run admin:create ».");
  }
  const adminId = rows[0].id;
  const stamp = nowIso();

  // — Compte arbitre de démonstration (mot de passe aléatoire, non communiqué) —
  await pool.query(
    `INSERT INTO users
       (id, email, password_hash, first_name, last_name, phone, role, admin_role,
        membership_status, referee_function, grade, grade_note, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,'referee',NULL,'active','central','regional',14.8,$7,$7)
     ON CONFLICT (id) DO NOTHING`,
    [
      `${DEMO_PREFIX}referee`,
      "arbitre.demo@cra-bingerville.test",
      hashPassword(randomBytes(24).toString("base64url")),
      "Arbitre",
      "Démo",
      "+225 07 00 00 00 00",
      stamp,
    ],
  );

  // — Images de la galerie (réutilise les visuels de marque) —
  const images = [
    {
      id: "d0000000-0000-4000-8000-000000000001",
      file: path.join("public", "brand", "cra-logo.jpeg"),
      stored: `${DEMO_PREFIX}gallery-logo.jpeg`,
      mime: "image/jpeg",
      title: "Logo de la CRA",
      caption: "Image de démonstration — logo officiel de la commission.",
    },
    {
      id: "d0000000-0000-4000-8000-000000000002",
      file: path.join("public", "icons", "icon-512.png"),
      stored: `${DEMO_PREFIX}gallery-icon.png`,
      mime: "image/png",
      title: "Emblème de la CRA",
      caption: "Image de démonstration — emblème utilisé pour l’application mobile.",
    },
  ];

  if (!url || !key) {
    console.warn("Supabase Storage non configuré : galerie ignorée.");
  } else {
    for (const [index, image] of images.entries()) {
      const buffer = await fs.readFile(image.file);
      await storageObject(`public/${image.stored}`, buffer, image.mime);
      await pool.query(
        `INSERT INTO documents
           (id, owner_id, original_name, stored_name, mime, size, sha256, visibility, purpose, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'public','public_image',$8)
         ON CONFLICT (id) DO NOTHING`,
        [
          image.id,
          adminId,
          path.basename(image.file),
          image.stored,
          image.mime,
          buffer.length,
          createHash("sha256").update(buffer).digest("hex"),
          stamp,
        ],
      );
      await pool.query(
        `INSERT INTO gallery_items
           (id, title, caption, document_id, status, created_by, created_at, updated_at)
         VALUES ($1,$2,$3,$4,'published',$5,$6,$6)
         ON CONFLICT (id) DO NOTHING`,
        [`${DEMO_PREFIX}gallery-${index + 1}`, image.title, image.caption, image.id, adminId, stamp],
      );
    }
  }

  // — Actualités —
  const news = [
    {
      id: `${DEMO_PREFIX}news-1`,
      title: "Journée de formation des arbitres régionaux",
      slug: "demo-formation-arbitres-regionaux",
      excerpt:
        "La CRA de Bingerville a réuni ses arbitres pour une journée de mise à niveau consacrée à la lecture du jeu et à la gestion des zones.",
      body: `La Commission Régionale des Arbitres de Bingerville a organisé une journée de formation à l’intention de ses arbitres régionaux et de ligue.

Au programme :
- rappel des Lois du Jeu et des dernières circulaires ;
- ateliers vidéo sur la lecture du jeu et la position de l’arbitre ;
- travail pratique sur la gestion des zones et la communication avec les assistants ;
- échanges sur la préparation physique et la récupération.

La commission remercie l’ensemble des participants pour leur implication. Ces rendez-vous réguliers s’inscrivent dans la démarche de progression continue portée par la CRA.

À Nous l’Excellence.`,
      tag: "Démo · Formation",
      imageId: "d0000000-0000-4000-8000-000000000001",
      publishedAt: iso(-12, 9),
    },
    {
      id: `${DEMO_PREFIX}news-2`,
      title: "Retour sur la journée de compétition régionale",
      slug: "demo-journee-competition-regionale",
      excerpt:
        "Les arbitres désignés par la CRA ont officié sur les rencontres de la journée, avec un bilan jugé satisfaisant par les observateurs.",
      body: `Les rencontres de la journée de compétition régionale se sont déroulées dans de bonnes conditions.

La CRA salue le sérieux des arbitres désignés ainsi que la qualité de la collaboration avec les délégués et les clubs recevants. Les rapports d’observation seront étudiés lors de la prochaine réunion technique.

Ce contenu est un exemple de démonstration destiné à vérifier l’affichage des actualités.`,
      tag: "Démo · Compétition",
      imageId: "d0000000-0000-4000-8000-000000000002",
      publishedAt: iso(-4, 17),
    },
  ];

  for (const item of news) {
    await pool.query(
      `INSERT INTO news
         (id, title, slug, excerpt, body, tag, image_id, status, published_at, created_by, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'published',$8,$9,$10,$10)
       ON CONFLICT (id) DO NOTHING`,
      [item.id, item.title, item.slug, item.excerpt, item.body, item.tag, item.imageId, item.publishedAt, adminId, stamp],
    );
  }

  // — Événements —
  const events = [
    {
      id: `${DEMO_PREFIX}event-1`,
      title: "Réunion technique des arbitres",
      description:
        "Point sur les désignations en cours, retour sur les rapports d’observation et préparation des prochaines journées.",
      startsAt: iso(9, 16),
      location: "Siège de la CRA — Bingerville",
      type: "Démo · Réunion",
    },
    {
      id: `${DEMO_PREFIX}event-2`,
      title: "Session de préparation physique",
      description:
        "Tests de condition physique et séance de terrain encadrée par le préparateur de la commission.",
      startsAt: iso(40, 8),
      location: "Complexe sportif de Bingerville",
      type: "Démo · Formation",
    },
  ];

  for (const item of events) {
    await pool.query(
      `INSERT INTO events
         (id, title, description, starts_at, location, type, status, created_by, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,'published',$7,$8,$8)
       ON CONFLICT (id) DO NOTHING`,
      [item.id, item.title, item.description, item.startsAt, item.location, item.type, adminId, stamp],
    );
  }

  // — Annonce interne —
  await pool.query(
    `INSERT INTO announcements
       (id, title, body, audience, status, published_at, created_by, created_at, updated_at)
     VALUES ($1,$2,$3,'all','published',$4,$5,$6,$6)
     ON CONFLICT (id) DO NOTHING`,
    [
      `${DEMO_PREFIX}announcement-1`,
      "Bienvenue sur la plateforme",
      "Cette annonce de démonstration vérifie l’affichage des annonces internes dans les espaces candidat et arbitre.",
      iso(-2, 10),
      adminId,
      stamp,
    ],
  );

  // — Rencontre publiée, désignation confirmée et score approuvé —
  await pool.query(
    `INSERT INTO matches
       (id, competition, home_team, away_team, venue, kickoff_at, status, notes,
        created_by, published_at, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,'published',$7,$8,$9,$10,$10)
     ON CONFLICT (id) DO NOTHING`,
    [
      `${DEMO_PREFIX}match-1`,
      "Ligue Régionale — Division 1",
      "AS Bingerville",
      "FC Adjamé",
      "Stade Municipal de Bingerville",
      iso(-18, 16),
      "Rencontre de démonstration.",
      adminId,
      iso(-20, 10),
      stamp,
    ],
  );

  await pool.query(
    `INSERT INTO designations
       (id, match_id, referee_id, referee_role, status, responded_at, notified_at,
        created_by, created_at, updated_at)
     VALUES ($1,$2,$3,'central','confirmed',$4,$5,$6,$7,$7)
     ON CONFLICT (id) DO NOTHING`,
    [
      `${DEMO_PREFIX}designation-1`,
      `${DEMO_PREFIX}match-1`,
      `${DEMO_PREFIX}referee`,
      iso(-19, 9),
      iso(-19, 8),
      adminId,
      stamp,
    ],
  );

  await pool.query(
    `INSERT INTO scores
       (id, designation_id, referee_id, home_score, away_score, notes, status,
        submitted_at, reviewed_by, reviewed_at, review_note)
     VALUES ($1,$2,$3,2,1,$4,'approved',$5,$6,$7,$8)
     ON CONFLICT (id) DO NOTHING`,
    [
      `${DEMO_PREFIX}score-1`,
      `${DEMO_PREFIX}designation-1`,
      `${DEMO_PREFIX}referee`,
      "Score de démonstration.",
      iso(-18, 18),
      adminId,
      iso(-17, 11),
      "Validé pour la démonstration.",
    ],
  );

  console.log("Contenu de démonstration en place :");
  console.log("  · 2 actualités publiées");
  console.log("  · 2 événements à venir");
  if (url && key) console.log("  · 2 photos de galerie publiées");
  console.log("  · 1 annonce interne publiée");
  console.log("  · 1 rencontre publiée avec score approuvé (/resultats)");
  console.log("  · 1 compte arbitre « Arbitre Démo » (mot de passe aléatoire)");
  console.log("\nNettoyage : npm run demo:clean");
}

async function remove() {
  const documentIds = [
    "d0000000-0000-4000-8000-000000000001",
    "d0000000-0000-4000-8000-000000000002",
  ];
  if (url && key) {
    const { rows } = await pool.query(
      `SELECT stored_name, visibility FROM documents
       WHERE id LIKE $1 OR id = ANY($2::text[])`,
      [`${DEMO_PREFIX}%`, documentIds],
    );
    for (const doc of rows) {
      await removeStorageObject(`${doc.visibility === "public" ? "public" : "private"}/${doc.stored_name}`);
    }
  }

  const statements = [
    "DELETE FROM gallery_items WHERE id LIKE $1",
    "DELETE FROM news WHERE id LIKE $1",
    "DELETE FROM events WHERE id LIKE $1",
    "DELETE FROM partners WHERE id LIKE $1",
    "DELETE FROM announcements WHERE id LIKE $1",
    "DELETE FROM matches WHERE id LIKE $1",
    `DELETE FROM documents WHERE id LIKE $1 OR id = ANY('{${documentIds.join(",")}}'::text[])`,
    "DELETE FROM users WHERE id LIKE $1",
  ];
  let total = 0;
  for (const statement of statements) {
    const result = await pool.query(statement, [`${DEMO_PREFIX}%`]);
    total += result.rowCount ?? 0;
  }
  console.log(`Contenu de démonstration supprimé (${total} ligne(s)).`);
}

try {
  await (clean ? remove() : seed());
} catch (error) {
  console.error(`Échec : ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
