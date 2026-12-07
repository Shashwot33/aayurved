import "server-only";

import pg from "pg";
import { createHash, randomUUID } from "node:crypto";
import { databaseOptions } from "../db/config.ts";
import { localEditorialStore } from "../db/editorial-local.ts";
import type { OwnerConfig } from "./owner-config.ts";
import { extendSession, newSession, sessionBinding, sessionValid, tokenHash, type SessionRecord } from "./session-record.ts";

const local = localEditorialStore<SessionRecord>("admin-sessions");
let pool: pg.Pool | undefined;

function database() {
  if (process.env.DATABASE_OWNER_ACCOUNTS_URL) {
    return pool ??= new pg.Pool({ ...databaseOptions("DATABASE_OWNER_ACCOUNTS_URL"), max: 3, allowExitOnIdle: true });
  }
  if (process.env.NODE_ENV === "production") throw new Error("Configure the admin session database.");
  return null;
}

export async function activePasswordHash(configuredHash: string) {
  const db = database();
  if (!db) return configuredHash;
  const source = createHash("sha256").update(configuredHash).digest("hex");
  const { rows: [row] } = await db.query<{ argon_hash: string }>(
    "SELECT argon_hash FROM catalog.owner_password_upgrades WHERE source_hash=$1", [source],
  );
  return row?.argon_hash ?? configuredHash;
}

export async function storePasswordUpgrade(configuredHash: string, verifiedHash: string, upgraded: string) {
  const db = database();
  if (!db) return;
  const source = createHash("sha256").update(configuredHash).digest("hex");
  await db.query(`INSERT INTO catalog.owner_password_upgrades (source_hash, argon_hash) VALUES ($1,$2)
    ON CONFLICT (source_hash) DO UPDATE SET argon_hash=EXCLUDED.argon_hash
    WHERE catalog.owner_password_upgrades.argon_hash=$3`, [source, upgraded, verifiedHash]);
}

type AuthEvent = "login succeeded" | "login failed" | "rate limited" | "OTP requested" |
  "OTP failed" | "owner invited" | "owner registered" | "owner removed" | "session revoked" | "SMS budget threshold";

export async function recordAuthEvent(event: AuthEvent, accountId?: string | null, ipHash?: string) {
  try {
    const db = database();
    if (db) {
      await db.query("INSERT INTO catalog.admin_auth_events (id,event,account_id,ip_hash) VALUES ($1,$2,$3,$4)",
        [randomUUID(), event, accountId ?? null, ipHash ?? null]);
    }
  } catch {
    console.error("Could not write an admin authentication audit event.");
  }
}

export async function recentAuthEvents() {
  const db = database();
  if (!db) return [];
  return (await db.query<{ id: string; event: AuthEvent; recorded_at: Date }>(
    "SELECT id,event,recorded_at FROM catalog.admin_auth_events ORDER BY recorded_at DESC LIMIT 50",
  )).rows;
}

export async function markNewOwnerDevice(accountId: string, deviceHash: string) {
  const db = database();
  if (!db) return false;
  const { rowCount } = await db.query(
    "INSERT INTO catalog.owner_devices (account_id, device_hash) VALUES ($1,$2) ON CONFLICT DO NOTHING",
    [accountId, deviceHash],
  );
  return Boolean(rowCount);
}

export async function issueSession(config: OwnerConfig, agent: string, accountId: string | null) {
  const { token, row } = newSession(config, agent, accountId);
  const db = database();
  if (db) {
    await db.query(`INSERT INTO catalog.admin_sessions
      (id, account_id, token_hash, ua_hash, created_at, last_seen_at, idle_expires_at, absolute_expires_at)
      VALUES ($1,$2,$3,$4,$5,$5,$6,$7)`,
    [row.id, accountId, row.token_hash, row.ua_hash, new Date(row.created_at),
      new Date(row.idle_expires_at), new Date(row.absolute_expires_at)]);
  } else {
    await local.change((rows) => { rows.push(row); });
  }
  return token;
}

const live = "revoked_at IS NULL AND idle_expires_at > now() AND absolute_expires_at > now()";

export async function readSession(config: OwnerConfig, token: string | undefined, agent: string, touch: boolean) {
  const hash = tokenHash(token);
  if (!hash) return null;
  const db = database();
  if (!db) {
    const read = (rows: SessionRecord[]) => {
      const row = rows.find((candidate) => candidate.token_hash === hash);
      const now = Date.now();
      if (!row || !sessionValid(row, config, agent, now)) return null;
      if (touch) extendSession(row, now);
      return { account_id: row.account_id };
    };
    return touch ? local.change(read) : read(await local.list());
  }
  const { rows: [row] } = await db.query<Pick<SessionRecord, "account_id" | "ua_hash">>(
    `SELECT account_id, ua_hash FROM catalog.admin_sessions WHERE token_hash=$1 AND ${live}`, [hash],
  );
  if (!row || row.ua_hash !== sessionBinding(config, agent, row.account_id)) return null;
  if (touch) {
    const { rowCount } = await db.query(`UPDATE catalog.admin_sessions SET last_seen_at=now(),
      idle_expires_at=LEAST(now() + interval '15 minutes', absolute_expires_at)
      WHERE token_hash=$1 AND ua_hash=$2 AND ${live}`, [hash, row.ua_hash]);
    if (!rowCount) return null;
  }
  return row;
}

export async function revokeSessions(scope: { token: string | undefined } | { accountId: string | null }) {
  const value = "token" in scope ? tokenHash(scope.token) : scope.accountId;
  if ("token" in scope && !value) return;
  const db = database();
  if (db) {
    const match = "token" in scope ? "token_hash=$1" : "account_id IS NOT DISTINCT FROM $1";
    const { rows } = await db.query<{ account_id: string | null }>(
      `UPDATE catalog.admin_sessions SET revoked_at=now() WHERE ${match} AND revoked_at IS NULL RETURNING account_id`, [value],
    );
    if (rows.length) await recordAuthEvent("session revoked", rows[0].account_id);
  } else {
    await local.change((rows) => {
      for (const row of rows) {
        if (("token" in scope ? row.token_hash === value : row.account_id === value) && row.revoked_at === null) {
          row.revoked_at = Date.now();
        }
      }
    });
  }
}
