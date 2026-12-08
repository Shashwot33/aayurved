import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

export function localEditorialWritable() {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_LOCAL_STORE === "true";
}

export function localEditorialStore<T>(name: "articles" | "offerings" | "owner-accounts" | "admin-sessions" | "credentials" | "admin-whatsapp") {
  const folder = resolve(".data");
  const filename = resolve(folder, name + ".json");
  const state = globalThis as typeof globalThis & { editorialWrites?: Map<string, Promise<unknown>> };
  const writes = state.editorialWrites ??= new Map();

  async function list(): Promise<T[]> {
    try {
      return JSON.parse(await readFile(filename, "utf8")) as T[];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }
  }

  function change<Result>(update: (items: T[]) => Result) {
    const operation = (writes.get(name) ?? Promise.resolve()).then(async () => {
      if (!localEditorialWritable()) throw new Error("Local editorial writes are disabled in production.");
      const items = await list();
      const result = update(items);
      await mkdir(folder, { recursive: true });
      const temporary = filename + "." + randomUUID() + ".tmp";
      try {
        await writeFile(temporary, JSON.stringify(items, null, 2), { mode: 0o600 });
        await rename(temporary, filename);
      } finally {
        await rm(temporary, { force: true });
      }
      return result;
    });
    writes.set(name, operation.catch(() => undefined));
    return operation;
  }

  return { list, change };
}
