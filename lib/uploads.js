import fs from "node:fs/promises";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { getDb, nowIso } from "@/lib/db";
import { ActionError } from "@/lib/validation";

// Vercel limite la taille d'une requête à 4,5 Mo : on garde une marge.
const MAX_SIZE = 4 * 1024 * 1024;
const TYPES = {
  pdf: {
    mime: "application/pdf",
    extension: "pdf",
    matches: (buffer) => buffer.subarray(0, 5).toString("latin1") === "%PDF-",
  },
  jpeg: {
    mime: "image/jpeg",
    extension: "jpg",
    matches: (buffer) =>
      buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  },
  png: {
    mime: "image/png",
    extension: "png",
    matches: (buffer) =>
      buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
};

export function uploadRoot() {
  return process.env.CRA_UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");
}

function detectType(buffer) {
  return Object.entries(TYPES).find(([, type]) => type.matches(buffer))?.[1] || null;
}

/* ————————— Stockage Supabase (production) ————————— */

function storageConfig() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return {
    url: url.replace(/\/$/, ""),
    key,
    bucket: process.env.SUPABASE_STORAGE_BUCKET || "documents",
  };
}

export function usingObjectStorage() {
  return Boolean(storageConfig());
}

function storageObjectPath(document) {
  return `${document.visibility === "public" ? "public" : "private"}/${document.stored_name}`;
}

async function storageRequest(method, objectPath, { body, contentType } = {}) {
  const config = storageConfig();
  if (!config) throw new Error("Stockage Supabase non configuré.");
  const headers = {
    Authorization: `Bearer ${config.key}`,
    apikey: config.key,
  };
  if (contentType) headers["Content-Type"] = contentType;
  const response = await fetch(
    `${config.url}/storage/v1/object/${config.bucket}/${objectPath}`,
    { method, headers, body },
  );
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Stockage Supabase : ${response.status} ${response.statusText} ${detail}`.trim(),
    );
  }
  return response;
}

/* ————————— Enregistrement ————————— */

export async function saveUpload({ file, ownerId, purpose = "application", visibility = "private" }) {
  if (!file || typeof file === "string" || !file.size) {
    throw new ActionError("Aucun fichier n’a été fourni.");
  }
  if (file.size > MAX_SIZE) {
    throw new ActionError("Le fichier dépasse la taille maximale autorisée de 4 Mo.");
  }
  if (visibility === "public" && purpose !== "public_image") {
    throw new ActionError("Ce type de document ne peut pas être public.");
  }
  if (visibility === "private" && !["application", "message"].includes(purpose)) {
    throw new ActionError("Destination de fichier non autorisée.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const type = detectType(buffer);
  if (!type) {
    throw new ActionError("Format non accepté. Utilisez un PDF, un JPEG ou un PNG.");
  }
  if (visibility === "public" && !["image/jpeg", "image/png"].includes(type.mime)) {
    throw new ActionError("La galerie n’accepte que des images JPEG ou PNG.");
  }

  const id = randomUUID();
  const storedName = `${id}.${type.extension}`;
  const folder = visibility === "public" ? "public" : "private";

  if (usingObjectStorage()) {
    await storageRequest("POST", `${folder}/${storedName}`, {
      body: buffer,
      contentType: type.mime,
    });
  } else {
    const directory = path.join(/*turbopackIgnore: true*/ uploadRoot(), folder);
    await fs.mkdir(/*turbopackIgnore: true*/ directory, { recursive: true });
    await fs.writeFile(
      /*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ directory, storedName),
      buffer,
      { flag: "wx" },
    );
  }

  const sha256 = createHash("sha256").update(buffer).digest("hex");
  await getDb()
    .prepare(
      `INSERT INTO documents
       (id, owner_id, original_name, stored_name, mime, size, sha256, visibility, purpose, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      ownerId,
      (file.name || "document").slice(0, 180),
      storedName,
      type.mime,
      buffer.length,
      sha256,
      visibility,
      purpose,
      nowIso(),
    );
  return { id, mime: type.mime, size: buffer.length, visibility, storedName };
}

export async function getDocument(id) {
  return getDb().prepare("SELECT * FROM documents WHERE id = ?").get(id);
}

export async function readDocumentFile(document) {
  if (usingObjectStorage()) {
    const response = await storageRequest(
      "GET",
      storageObjectPath(document),
    );
    return Buffer.from(await response.arrayBuffer());
  }
  const directory = path.join(
    /*turbopackIgnore: true*/ uploadRoot(),
    document.visibility === "public" ? "public" : "private",
  );
  return fs.readFile(/*turbopackIgnore: true*/ path.join(directory, document.stored_name));
}

export async function deleteDocumentRecord(id) {
  const document = await getDocument(id);
  if (!document) return { changes: 0 };
  if (usingObjectStorage()) {
    await storageRequest("DELETE", storageObjectPath(document)).catch(() => {});
  } else {
    const directory = path.join(
      /*turbopackIgnore: true*/ uploadRoot(),
      document.visibility === "public" ? "public" : "private",
    );
    await fs
      .unlink(/*turbopackIgnore: true*/ path.join(directory, document.stored_name))
      .catch(() => {});
  }
  return getDb().prepare("DELETE FROM documents WHERE id = ?").run(id);
}
