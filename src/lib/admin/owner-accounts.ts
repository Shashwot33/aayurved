import "server-only";

import { randomUUID } from "node:crypto";
import pg from "pg";
import { databaseOptions } from "../db/config.ts";
import { localEditorialStore } from "../db/editorial-local.ts";
import { revokeSessions } from "./session-store.ts";
import { decryptPhone, encryptPhone, lookupPhone } from "./phone-encryption.ts";
import { ownerLoginOtpEnabled } from "./owner-config.ts";

type Account = { id: string; slot: number; phone: string; name: string | null };
type StoredAccount = Omit<Account, "phone"> & { phone_ciphertext: Buffer };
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

type LoginOtpNumber = { phone: string; revision: string };
// Keep the storage identifiers for numbers saved by the original login verification flow.
const localLoginOtp = localEditorialStore<LoginOtpNumber>("admin-whatsapp");
const loginOtpEncryptionScope = "admin-whatsapp";

export async function ownerLoginOtp(): Promise<LoginOtpNumber | null> {
  const initial = process.env.ADMIN_LOGIN_OTP_PHONE?.trim();
  if (!ownerLoginOtpEnabled()) return null;
  const phone = normalizeOwnerPhone(initial);
  if (!phone) throw new Error("Invalid admin SMS number.");
  const db = database();
  if (!db) return (await localLoginOtp.list())[0] ?? { phone, revision: phone };
  const { rows: [row] } = await db.query<{ revision: string; encrypted_phone: Buffer }>(
    "SELECT revision, encrypted_phone FROM catalog.admin_login_otp WHERE singleton",
  );
  return row ? { revision: row.revision, phone: decryptPhone(row.encrypted_phone, loginOtpEncryptionScope) } : { phone, revision: phone };
}

export async function changeOwnerLoginOtp(current: LoginOtpNumber, phone: string) {
  const revision = randomUUID();
  const db = database();
  if (!db) return localLoginOtp.change((rows) => {
    if ((rows[0]?.revision ?? normalizeOwnerPhone(process.env.ADMIN_LOGIN_OTP_PHONE)) !== current.revision) return false;
    rows[0] = { phone, revision };
    return true;
  });
  const encrypted = encryptPhone(phone, loginOtpEncryptionScope);
  const result = current.revision === current.phone
    ? await db.query("INSERT INTO catalog.admin_login_otp (revision, encrypted_phone) VALUES ($1,$2) ON CONFLICT DO NOTHING", [revision, encrypted])
    : await db.query("UPDATE catalog.admin_login_otp SET revision=$1, encrypted_phone=$2 WHERE revision=$3", [revision, encrypted, current.revision]);
  return Boolean(result.rowCount);
}

function accountFromRow({ phone_ciphertext, ...row }: StoredAccount): Account {
  return { ...row, phone: decryptPhone(phone_ciphertext, row.id) };
}

const accountColumns = "id, slot, phone_ciphertext, name";

export async function listOwnerAccounts() {
  const db = database();
  if (!db) return local.list();
  return (await db.query<StoredAccount>(`SELECT ${accountColumns} FROM catalog.owner_accounts ORDER BY slot`)).rows.map(accountFromRow);
}

export async function findOwnerAccount(id: string) {
  const db = database();
  if (!db) return (await local.list()).find((row) => row.id === id) ?? null;
  const { rows: [row] } = await db.query<StoredAccount>(`SELECT ${accountColumns} FROM catalog.owner_accounts WHERE id=$1`, [id]);
  return row ? accountFromRow(row) : null;
}

export async function findOwnerByPhone(phone: string) {
  const db = database();
  if (!db) return (await local.list()).find((row) => row.phone === phone) ?? null;
  const { rows: [row] } = await db.query<StoredAccount>(`SELECT ${accountColumns} FROM catalog.owner_accounts WHERE phone_lookup=$1`, [lookupPhone(phone)]);
  return row ? accountFromRow(row) : null;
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
  const encrypted = encryptPhone(phone, id);
  const lookup = lookupPhone(phone);
  for (const slot of [1, 2]) {
    const { rowCount } = await db.query("INSERT INTO catalog.owner_accounts (id, slot, phone_ciphertext, phone_lookup) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING", [id, slot, encrypted, lookup]);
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
  if (!db) {
    await local.change((rows) => {
      const index = rows.findIndex((row) => row.id === id);
      if (index >= 0) rows.splice(index, 1);
    });
    await revokeSessions({ accountId: id });
    return;
  }
  await db.query("DELETE FROM catalog.owner_accounts WHERE id=$1", [id]);
}
