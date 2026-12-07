import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { del, put } from "@vercel/blob";
import { matchesSignature, mediaExtensions, validateUpload } from "@/lib/storage/media";
import { localEditorialWritable } from "@/lib/db/editorial-local";

export const editorialImageDirectory = resolve(".data/editorial-media");

export function editorialImagePath(key: string) {
  return /^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key) ? resolve(editorialImageDirectory, key) : null;
}

export async function uploadEditorialImage(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || !file.size) return null;
  validateUpload({ kind: "poster", filename: file.name, contentType: file.type, size: file.size });
  const body = Buffer.from(await file.arrayBuffer());
  if (!matchesSignature(body, file.type)) throw new Error("The photo contents do not match its file type.");
  const key = randomUUID() + "." + mediaExtensions[file.type];

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const result = await put("editorial/" + key, body, { access: "public", contentType: file.type });
    return { url: result.url, discard: () => del(result.url) };
  }
  if (!localEditorialWritable()) throw new Error("Configure Blob storage to upload photos in production.");
  const path = editorialImagePath(key)!;
  await mkdir(editorialImageDirectory, { recursive: true });
  await writeFile(path, body, { flag: "wx" });
  return { url: "/editorial-media/" + key, discard: () => rm(path, { force: true }) };
}
