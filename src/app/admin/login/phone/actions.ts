"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { adminRateLimiter } from "@/lib/admin/rate-limiter";
import { limitKey, trustedClientIp, verifyChallenge } from "@/lib/admin/sign-in-protection";
import { findOwnerAccount, findOwnerByPhone, normalizeOwnerPhone, registerOwner } from "@/lib/admin/owner-accounts";
import { ownerConfig } from "@/lib/admin/owner-config";
import { checkOwnerCode, ownerSmsConfigured, sendOwnerCode, sendOwnerDeviceNotice } from "@/lib/admin/owner-sms";
import { phoneChallengeCookie, readPhoneChallenge, signPhoneChallenge } from "@/lib/admin/phone-tokens";
import { sessionCookie, sessionCookieOptions } from "@/lib/admin/session-record";
import { issueSession, markNewOwnerDevice, recordAuthEvent, revokeSessions } from "@/lib/admin/session-store";

const hour = 60 * 60 * 1000;
const dailySmsLimit = 20;
const deviceCookie = "__Host-owner-device";
const page = "/admin/login/phone";
const cookieOptions = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" };

async function requireOrigin() {
  const config = ownerConfig();
  if (!config || (await headers()).get("origin") !== config.origin) redirect("/admin/login?error=origin");
  if (!ownerSmsConfigured()) redirect(page + "?error=setup");
  return config;
}

async function reserveSms(secret: string) {
  const used = await adminRateLimiter().record(limitKey(secret, "sms-site-budget"), 24 * hour);
  if (used === dailySmsLimit * 0.8) {
    console.warn("Owner SMS usage reached 80 percent of its daily budget.");
    await recordAuthEvent("SMS budget threshold");
  }
  return used <= dailySmsLimit;
}

export async function startPhoneLogin(form: FormData) {
  const config = await requireOrigin();
  const phone = normalizeOwnerPhone(form.get("phone"));
  const suppliedName = form.get("name");
  const name = typeof suppliedName === "string" ? suppliedName.trim() : "";
  const ip = trustedClientIp(await headers());
  if (!phone || !ip || name.length > 80 || (name && name.length < 2) ||
      !(await verifyChallenge(form, ip, "admin-sms", new URL(config.origin).hostname))) redirect(page + "?error=request");
  const counts = await (async () => {
    const limiter = adminRateLimiter();
    return Promise.all([
      limiter.record(limitKey(config.sessionSecret, "sms-start-hour", phone), hour),
      limiter.record(limitKey(config.sessionSecret, "sms-start-day", phone), 24 * hour),
      limiter.record(limitKey(config.sessionSecret, "sms-start-ip", ip), hour),
    ]);
  })().catch(() => null);
  const auditIp = limitKey(config.sessionSecret, "audit-ip", ip);
  if (!counts || counts[0] > 3 || counts[1] > 5 || counts[2] > 10) {
    await recordAuthEvent("rate limited", null, auditIp);
    redirect(page + "?error=request");
  }
  const account = await findOwnerByPhone(phone).catch(() => null);
  if (!account || (!account.name && !name)) redirect(page + "?error=request");
  if (!(await reserveSms(config.sessionSecret).catch(() => false))) {
    await recordAuthEvent("rate limited", account.id, auditIp);
    redirect(page + "?error=request");
  }

  const sid = await sendOwnerCode(phone);
  await recordAuthEvent(sid ? "OTP requested" : "OTP failed", account.id, auditIp);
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
  const ip = trustedClientIp(await headers());
  if (!ip) redirect(page + "?step=verify&error=code");
  const auditIp = limitKey(config.sessionSecret, "audit-ip", ip);
  const checks = await (async () => adminRateLimiter().record(
    limitKey(config.sessionSecret, "sms-check", account.phone), 15 * 60 * 1000,
  ))().catch(() => null);
  if (checks === null || checks > 5) {
    await recordAuthEvent("rate limited", account.id, auditIp);
    redirect(page + "?error=limited");
  }

  if (!(await checkOwnerCode(challenge.sid, account.phone, code))) {
    await recordAuthEvent("OTP failed", account.id, auditIp);
    redirect(page + "?step=verify&error=code");
  }
  if (!account.name) {
    if (form.get("confirm-name") !== "on" || !(await registerOwner(account.id, challenge.name))) redirect(page + "?error=expired");
    await recordAuthEvent("owner registered", account.id, auditIp);
  }
  jar.set(phoneChallengeCookie, "", { ...cookieOptions, maxAge: 0 });
  await revokeSessions({ token: jar.get(sessionCookie)?.value });
  const token = await issueSession(config, (await headers()).get("user-agent") ?? "", account.id);
  jar.set(sessionCookie, token, sessionCookieOptions);
  await recordAuthEvent("login succeeded", account.id, auditIp);
  const known = jar.get(deviceCookie)?.value ?? "";
  const device = /^[A-Za-z0-9_-]{43}$/.test(known) ? known : randomBytes(32).toString("base64url");
  const firstSeen = await markNewOwnerDevice(account.id, limitKey(config.sessionSecret, "device", device)).catch(() => false);
  if (firstSeen && !(await (async () => await reserveSms(config.sessionSecret) &&
      await sendOwnerDeviceNotice(account.phone))().catch(() => false))) {
    console.warn("Could not send an owner new-browser notice.");
  }
  jar.set(deviceCookie, device, { ...sessionCookieOptions, maxAge: 180 * 24 * 60 * 60 });
  redirect("/admin");
}
