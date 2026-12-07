import "server-only";

import { randomUUID } from "node:crypto";
import pg from "pg";
import { databaseOptions } from "../db/config.ts";
import { localEditorialStore } from "../db/editorial-local.ts";

type Account = { id: string; slot: number; phone: string; name: string | null };
const local = localEditorialStore<Account>("owner-accounts");
let pool: pg.Pool | undefined;

function database() {
  if (!process.env.DATABASE_OWNER_ACCOUNTS_URL) {
    if (process.env.NODE_ENV === "production") throw new Error("Configure the owner account database.");
    return null;
  }
  return pool ??= new pg.Pool({ ...databaseOptions("DATABASE_OWNER_ACCOUNTS_URL"), max: 3, allowExitOnIdle: true });
}

export function ownerAccountsConfigured() {
  return process.env.NODE_ENV !== "production" || Boolean(process.env.DATABASE_OWNER_ACCOUNTS_URL);
}

export function normalizeOwnerPhone(input: unknown) {
  if (typeof input !== "string" || input.length > 32) return null;
  const digits = input.trim().replace(/[ ()-]/g, "");
  if (/^9[78]\d{8}$/.test(digits)) return "+977" + digits;
  return /^\+[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

export async function listOwnerAccounts() {
  const db = database();
  if (!db) return local.list();
  return (await db.query<Account>("SELECT id, slot, phone, name FROM catalog.owner_accounts ORDER BY slot")).rows;
}

export async function findOwnerAccount(id: string) {
  const db = database();
  if (!db) return (await local.list()).find((row) => row.id === id) ?? null;
  return (await db.query<Account>("SELECT id, slot, phone, name FROM catalog.owner_accounts WHERE id=$1", [id])).rows[0] ?? null;
}

export async function inviteOwner(phone: string) {
  const db = database();
  const id = randomUUID();
  if (!db) return local.change((rows) => {
    if (rows.some((row) => row.phone === phone)) return false;
    const slot = [1, 2].find((number) => !rows.some((row) => row.slot === number));
    if (!slot) return false;
    rows.push({ id, slot, phone, name: null });
    return true;
  });
  for (const slot of [1, 2]) {
    const { rowCount } = await db.query("INSERT INTO catalog.owner_accounts (id, slot, phone) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [id, slot, phone]);
    if (rowCount) return true;
  }
  return false;
}

export async function registerOwner(id: string, name: string) {
  const db = database();
  if (!db) return local.change((rows) => {
    const row = rows.find((item) => item.id === id);
    if (!row) return false;
    row.name ??= name;
    return true;
  });
  return Boolean((await db.query(
    "UPDATE catalog.owner_accounts SET name=coalesce(name,$2) WHERE id=$1", [id, name],
  )).rowCount);
}

export async function removeOwner(id: string) {
  const db = database();
  if (!db) return local.change((rows) => {
    const index = rows.findIndex((row) => row.id === id);
    if (index >= 0) rows.splice(index, 1);
  });
  await db.query("DELETE FROM catalog.owner_accounts WHERE id=$1", [id]);
}
