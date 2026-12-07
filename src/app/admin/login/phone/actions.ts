"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { LoginLimiter } from "@/lib/admin/login-limit";
import { findOwnerAccount, listOwnerAccounts, normalizeOwnerPhone, registerOwner } from "@/lib/admin/owner-accounts";
import { ownerConfig } from "@/lib/admin/owner-config";
import { checkOwnerCode, ownerSmsConfigured, sendOwnerCode } from "@/lib/admin/owner-sms";
import { phoneChallengeCookie, readPhoneChallenge, signPhoneChallenge, signPhoneSession } from "@/lib/admin/phone-tokens";

const starts = new LoginLimiter();
const checks = new LoginLimiter();
const page = "/admin/login/phone";
const cookieOptions = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" };

async function requireOrigin() {
  const config = ownerConfig();
  if (!config || (await headers()).get("origin") !== config.origin) redirect("/admin/login?error=origin");
  if (!ownerSmsConfigured()) redirect(page + "?error=setup");
  return config;
}

export async function startPhoneLogin(form: FormData) {
  const config = await requireOrigin();
  const phone = normalizeOwnerPhone(form.get("phone"));
  const suppliedName = form.get("name");
  const name = typeof suppliedName === "string" ? suppliedName.trim() : "";
  if (!phone || name.length > 80 || (name && name.length < 2)) redirect(page + "?error=details");
  const owners = await listOwnerAccounts().catch(() => null);
  if (!owners) redirect(page + "?error=setup");
  const account = owners.find((row) => row.phone === phone);
  if (!account) redirect(page + "?error=request");
  if (!account.name && !name) redirect(page + "?error=name");
  if (!starts.check(account.id)) redirect(page + "?error=limited");
  starts.fail(account.id);

  const sid = await sendOwnerCode(phone);
  if (!sid) redirect(page + "?error=request");
  const token = await signPhoneChallenge(config.sessionSecret, { id: account.id, name, sid });
  (await cookies()).set(phoneChallengeCookie, token, { ...cookieOptions, maxAge: 300 });
  redirect(page + "?step=verify");
}

export async function finishPhoneLogin(form: FormData) {
  const config = await requireOrigin();
  const jar = await cookies();
  const challenge = await readPhoneChallenge(config.sessionSecret, jar.get(phoneChallengeCookie)?.value);
  if (!challenge) redirect(page + "?error=expired");
  const code = form.get("code");
  if (typeof code !== "string" || !/^\d{4,10}$/.test(code)) redirect(page + "?step=verify&error=code");
  const account = await findOwnerAccount(challenge.id).catch(() => null);
  if (!account) redirect(page + "?error=expired");
  if (!checks.check(account.id)) redirect(page + "?error=limited");
  checks.fail(account.id);

  if (!(await checkOwnerCode(challenge.sid, account.phone, code))) redirect(page + "?step=verify&error=code");
  if (!account.name && !(await registerOwner(account.id, challenge.name))) redirect(page + "?error=expired");
  jar.set(phoneChallengeCookie, "", { ...cookieOptions, maxAge: 0 });
  jar.set("__Host-owner-session", await signPhoneSession(config.sessionSecret, account.id), { ...cookieOptions, maxAge: 3600 });
  starts.clear(account.id);
  checks.clear(account.id);
  redirect("/admin");
}
