import "server-only";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { matchesSignature } from "../storage/media.ts";
import { databaseOptions } from "./config.ts";
import { localEditorialStore, localEditorialWritable } from "./editorial-local.ts";

type Credential = { id: string; title: string; content_type: string };
type LocalCredential = Credential & { base64: string };
const local = localEditorialStore<LocalCredential>("credentials");
let readPool: pg.Pool | undefined;
let writePool: pg.Pool | undefined;

function usesDatabase() {
  return process.env.CREDENTIALS_SOURCE === "database" || process.env.CONTENT_SOURCE === "database" ||
    process.env.EDITORIAL_CATALOG_SOURCE === "database";
}

function reader() {
  return readPool ??= new pg.Pool({ ...databaseOptions("DATABASE_CONTENT_URL"), max: 3 });
}

function writer() {
  return writePool ??= new pg.Pool({ ...databaseOptions("DATABASE_CONTENT_WRITER_URL"), max: 2 });
}

export function credentialsWritable() {
  return usesDatabase() ? process.env.CONTENT_ADMIN_WRITES_ENABLED === "true" : localEditorialWritable();
}

export async function listCredentials(): Promise<Credential[]> {
  if (!usesDatabase()) return (await local.list()).map(({ id, title, content_type }) => ({ id, title, content_type }));
  return (await reader().query<Credential>(
    "SELECT id, title, content_type FROM catalog.public_clinic_credentials ORDER BY created_at DESC",
  )).rows;
}

const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

export async function readCredential(id: string) {
  if (!idPattern.test(id)) return null;
  if (!usesDatabase()) {
    const row = (await local.list()).find((item) => item.id === id);
    return row ? { content_type: row.content_type, document: Buffer.from(row.base64, "base64") } : null;
  }
  return (await reader().query<{ content_type: string; document: Buffer }>(
    "SELECT content_type, document FROM catalog.public_clinic_credentials WHERE id=$1", [id],
  )).rows[0] ?? null;
}

export async function publishCredential(title: string, file: File) {
  if (!credentialsWritable()) throw new Error("Certificate publishing is disabled.");
  if (title.length < 2 || title.length > 120 || !allowedTypes.has(file.type) ||
      !file.size || file.size > 3 * 1024 * 1024) {
    throw new Error("Use a title and a PDF, JPEG, PNG, or WebP file up to 3 MB.");
  }
  const contents = Buffer.from(await file.arrayBuffer());
  const valid = file.type === "application/pdf"
    ? contents.subarray(0, 5).toString("ascii") === "%PDF-"
    : matchesSignature(contents, file.type);
  if (!valid) throw new Error("The file contents do not match its type.");
  const id = randomUUID();
  if (!usesDatabase()) {
    await local.change((rows) => rows.unshift({ id, title, content_type: file.type, base64: contents.toString("base64") }));
    return id;
  }
  await writer().query("INSERT INTO catalog.clinic_credentials (id,title,content_type,document) VALUES ($1,$2,$3,$4)",
    [id, title, file.type, contents]);
  return id;
}

export async function deleteCredential(id: string) {
  if (!credentialsWritable() || !idPattern.test(id)) return false;
  if (!usesDatabase()) return local.change((rows) => {
    const index = rows.findIndex((item) => item.id === id);
    if (index < 0) return false;
    rows.splice(index, 1);
    return true;
  });
  return Boolean((await writer().query("DELETE FROM catalog.clinic_credentials WHERE id=$1", [id])).rowCount);
}
