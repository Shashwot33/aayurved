import "server-only";

import { ownerSmsEnabled } from "./owner-sms";

import { findOwnerAccount } from "./owner-accounts";
import { loginVerification } from "./login-verification";
import { cookies, headers } from "next/headers";
import type { NextRequest } from "next/server";
import { ownerConfig } from "./owner-config.ts";
import { sessionCookie } from "./session-record";
import { readSession } from "./session-store";
import { adminGoogleConfig } from "./google-login";

export async function getOwnerAccess(request?: NextRequest) {
  const config = ownerConfig();
  if (!config) return { status: "unavailable" as const };

  const token = request
    ? request.cookies.get(sessionCookie)?.value
    : (await cookies()).get(sessionCookie)?.value;

  if (!token) return { status: "anonymous" as const };
  const requestHeaders = request?.headers ?? await headers();
  const touch = !request && !requestHeaders.has("next-router-prefetch") &&
    !requestHeaders.has("next-router-segment-prefetch") && requestHeaders.get("purpose") !== "prefetch" &&
    requestHeaders.get("sec-purpose") !== "prefetch";
  const session = await (async () => {
    const verification = await loginVerification();
    const agent = requestHeaders.get("user-agent") ?? "";
    const passwordSession = await readSession({ ...config, loginOtpRevision: verification?.revision }, token, agent, touch);
    if (passwordSession) return passwordSession;
    const google = adminGoogleConfig();
    return google ? readSession(google.owner, token, agent, touch) : null;
  })().catch(() => null);
  if (!session) return { status: "anonymous" as const };
  if (!session.account_id) return { status: "authorized" as const, subject: "owner", name: "Superadmin", origin: config.origin };
  if (!ownerSmsEnabled()) return { status: "anonymous" as const };
  const account = await findOwnerAccount(session.account_id).catch(() => null);
  if (!account?.name) return { status: "anonymous" as const };
  return { status: "authorized" as const, subject: account.id, name: account.name, origin: config.origin };
}
