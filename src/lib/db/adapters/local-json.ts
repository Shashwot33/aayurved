import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Review, ReviewRepository } from "../types.ts";

const directory = resolve(".data");
const file = resolve(directory, "reviews.json");

export async function readLocalReviews(): Promise<Review[]> {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

const processState = globalThis as typeof globalThis & { reviewWrites?: Promise<unknown> };

function change<T>(apply: (rows: Review[]) => T): Promise<T> {
  const write = (processState.reviewWrites ?? Promise.resolve()).then(async () => {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_STORE !== "true") {
      throw new Error("Local review database writes are disabled in production.");
    }
    const rows = await readLocalReviews();
    const result = apply(rows);
    if (rows.some((row) => row.isPublished && !row.consentConfirmed)) {
      throw new Error("Confirm customer permission before publishing.");
    }
    await mkdir(directory, { recursive: true });
    const temporary = file + "." + randomUUID();
    try {
      await writeFile(temporary, JSON.stringify(rows, null, 2), { mode: 0o600 });
      await rename(temporary, file);
    } finally {
      await rm(temporary, { force: true });
    }
    return result;
  });
  processState.reviewWrites = write.catch(() => undefined);
  return write;
}

export const localReviews: ReviewRepository = {
  async list({ publishedOnly, status, type, search, offset = 0, limit }) {
    const term = search?.toLowerCase();
    const matches = (await readLocalReviews()).filter((row) =>
      (!publishedOnly || row.isPublished && row.consentConfirmed) &&
      (!status || row.isPublished === (status === "published")) &&
      (!type || row.type === type) &&
      (!term || [row.title, row.customerName, row.caption, row.body].some(
        (value) => value?.toLowerCase().includes(term),
      )),
    );
    matches.sort((a, b) => a.sortOrder - b.sortOrder ||
      b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
    return { items: matches.slice(offset, limit === undefined ? undefined : offset + limit), total: matches.length };
  },
  async getById(id) {
    return (await readLocalReviews()).find((row) => row.id === id) ?? null;
  },
  create(input, identity) {
    return change((rows) => {
      const now = new Date().toISOString();
      const row = { ...input, ...(identity ?? { id: randomUUID(), createdAt: now, updatedAt: now }) };
      if (rows.some(({ id }) => id === row.id)) throw new Error("Review already exists.");
      rows.push(row);
      return row;
    });
  },
  update(id, patch) {
    return change((rows) => {
      const row = rows.find((item) => item.id === id);
      if (!row) throw new Error("Review could not be found.");
      return Object.assign(row, patch, { updatedAt: new Date().toISOString() });
    });
  },
  remove(id) {
    return change((rows) => {
      const index = rows.findIndex((row) => row.id === id);
      if (index !== -1) rows.splice(index, 1);
    });
  },
  setPublished(ids, published) {
    return change((rows) => {
      const now = new Date().toISOString();
      for (const row of rows) {
        if (ids.includes(row.id)) Object.assign(row, { isPublished: published, updatedAt: now });
      }
    });
  },
  reorder(orderedIds) {
    return change((rows) => {
      const now = new Date().toISOString();
      orderedIds.forEach((id, sortOrder) => {
        const row = rows.find((item) => item.id === id);
        if (row) Object.assign(row, { sortOrder, updatedAt: now });
      });
    });
  },
};
