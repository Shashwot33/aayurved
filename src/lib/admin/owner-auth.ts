import "server-only";

import { ownerSmsEnabled } from "./owner-sms";

import { findOwnerAccount } from "./owner-accounts";
import { readPhoneSession } from "./phone-tokens";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { ownerConfig } from "./owner-config.ts";
import { resolveOwnerAccess } from "./owner-access.ts";

const COOKIE_NAME = "__Host-owner-session";

export async function getOwnerAccess(request?: NextRequest) {
  const config = ownerConfig();

  const token = request
    ? request.cookies.get(COOKIE_NAME)?.value
    : (await cookies()).get(COOKIE_NAME)?.value;

  const recovery = await resolveOwnerAccess(config, token);
  if (recovery.status === "authorized") return { ...recovery, name: "Superadmin" };
  if (!config || !token || !ownerSmsEnabled()) return recovery;
  const id = await readPhoneSession(config.sessionSecret, token);
  if (!id) return recovery;
  const account = await findOwnerAccount(id).catch(() => null);
  if (!account?.name) return { status: "anonymous" as const };
  return { status: "authorized" as const, subject: account.id, name: account.name, origin: config.origin };
}