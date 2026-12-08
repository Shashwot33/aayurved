import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import type { OwnerConfig } from "./owner-config.ts";

export const sessionCookie = "__Host-owner-session";
export const sessionCookieOptions = { httpOnly: true, secure: true, sameSite: "strict" as const, path: "/" };
export const idleMs = 15 * 60 * 1000;
export const absoluteMs = 8 * 60 * 60 * 1000;

export type SessionRecord = {
  id: string;
  account_id: string | null;
  token_hash: string;
  ua_hash: string;
  created_at: number;
  last_seen_at: number;
  idle_expires_at: number;
  absolute_expires_at: number;
  revoked_at: number | null;
};

export function tokenHash(token: string | undefined) {
  return token && /^[A-Za-z0-9_-]{43}$/.test(token)
    ? createHash("sha256").update(token).digest("hex") : null;
}

export function sessionBinding(config: OwnerConfig, userAgent: string, accountId: string | null) {
  return createHmac("sha256", Buffer.from(config.sessionSecret, "hex"))
    .update(JSON.stringify([userAgent, accountId, accountId === null
      ? [config.username ?? config.email, config.password ?? config.passwordHash,
        ...(config.loginOtpRevision ? ["sms", config.loginOtpRevision] : []),
        ...(config.googleIdentity ? ["google", config.googleIdentity] : [])] : null]))
    .digest("hex");
}

export function newSession(config: OwnerConfig, userAgent: string, accountId: string | null, now = Date.now()) {
  const token = randomBytes(32).toString("base64url");
  const row: SessionRecord = {
    id: randomUUID(), account_id: accountId, token_hash: tokenHash(token)!,
    ua_hash: sessionBinding(config, userAgent, accountId), created_at: now, last_seen_at: now,
    idle_expires_at: now + idleMs, absolute_expires_at: now + absoluteMs, revoked_at: null,
  };
  return { token, row };
}

export function sessionValid(row: SessionRecord, config: OwnerConfig, userAgent: string, now: number) {
  return row.revoked_at === null && now < row.idle_expires_at && now < row.absolute_expires_at &&
    row.ua_hash === sessionBinding(config, userAgent, row.account_id);
}

export function extendSession(row: SessionRecord, now: number) {
  row.last_seen_at = now;
  row.idle_expires_at = Math.min(now + idleMs, row.absolute_expires_at);
}
