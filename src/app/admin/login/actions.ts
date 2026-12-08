"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ownerConfig } from "@/lib/admin/owner-config";
import { verifyOwnerCredentials } from "@/lib/admin/owner-credentials";
import { adminRateLimiter } from "@/lib/admin/rate-limiter";
import { limitKey, trustedClientIp, verifyChallenge } from "@/lib/admin/sign-in-protection";
import { sessionCookie, sessionCookieOptions } from "@/lib/admin/session-record";
import { activePasswordHash, issueSession, recordAuthEvent, revokeSessions, storePasswordUpgrade } from "@/lib/admin/session-store";
import { passwordHashNeedsUpgrade, upgradePasswordHash, usablePepper } from "@/lib/admin/argon-password";
import { loginVerification } from "@/lib/admin/login-verification";
import { sendEmailLoginCode, verifyEmailLoginCode } from "@/lib/admin/email-login";
import { checkOwnerCode, sendOwnerCode } from "@/lib/admin/owner-sms";
import { readPhoneChallenge, signPhoneChallenge } from "@/lib/admin/phone-tokens";

const loginOtpCookie = "__Host-admin-login-otp";

export async function loginOwner(formData: FormData): Promise<void> {
  const config = ownerConfig();
  if (!config) {
    throw new Error("Owner login is not configured.");
  }

  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== config.origin) {
    redirect("/admin/login?error=origin");
  }

  const username = formData.get("username") ?? formData.get("email");
  const password = formData.get("password");

  const ip = trustedClientIp(requestHeaders);
  if (!ip) redirect("/admin/login?error=unavailable");
  const auditIp = limitKey(config.sessionSecret, "audit-ip", ip);
  const identity = typeof username === "string" && username.length <= 254 ? username.trim().toLowerCase() : "";
  const key = limitKey(config.sessionSecret, "password-pair", ip, identity);
  const counts = await (async () => {
    const limiter = adminRateLimiter();
    const window = 15 * 60 * 1000;
    return Promise.all([
      limiter.record(key, window),
      limiter.record(limitKey(config.sessionSecret, "password-ip", ip), window),
      limiter.record(limitKey(config.sessionSecret, "password-account", identity), window),
    ]);
  })().catch(() => null);
  if (!counts) redirect("/admin/login?error=unavailable");
  const [pair, network, account] = counts;
  if ((pair > 3 || network > 3) && !(await verifyChallenge(formData, ip, "admin-password", new URL(config.origin).hostname))) {
    await recordAuthEvent("rate limited", null, auditIp);
    redirect("/admin/login?error=challenge");
  }
  const storedHash = config.password ? config.passwordHash : await activePasswordHash(config.passwordHash).catch(() => null);
  if (storedHash === null) redirect("/admin/login?error=unavailable");
  const valid = await verifyOwnerCredentials({ ...config, passwordHash: storedHash }, username, password);

  if (!valid) {
    await recordAuthEvent("login failed", null, auditIp);
    await new Promise((resolve) => setTimeout(resolve, Math.min(2000, 300 + 100 * Math.max(pair, network, account))));
    redirect(pair >= 3 || network >= 3 ? "/admin/login?error=challenge" : "/admin/login?error=invalid");
  }

  const cookieStore = await cookies();
  const verification = await loginVerification().catch(() => false as const);
  if (verification === false) redirect("/admin/login?error=unavailable");
  const pepper = usablePepper();
  let verifiedHash = storedHash;
  if (!config.password && typeof password === "string" && pepper && passwordHashNeedsUpgrade(storedHash)) {
    await storePasswordUpgrade(config.passwordHash, storedHash, await upgradePasswordHash(password, pepper));
    if (verification) verifiedHash = await activePasswordHash(config.passwordHash);
  }
  if (verification) {
    const { channel, recipient, revision } = verification;
    cookieStore.delete(loginOtpCookie);
    const count = await adminRateLimiter().record(limitKey(config.sessionSecret, channel + "-send", "owner"), 15 * 60 * 1000).catch(() => Infinity);
    if (count > 5) redirect("/admin/login?error=unavailable");
    const sid = channel === "email"
      ? await sendEmailLoginCode(recipient, config.sessionSecret)
      : await sendOwnerCode(recipient, "login");
    if (!sid) redirect("/admin/login?error=unavailable");
    const purpose = channel + "-login";
    const proof = limitKey(config.sessionSecret, purpose, revision, requestHeaders.get("user-agent") ?? "", verifiedHash);
    cookieStore.set(loginOtpCookie, await signPhoneChallenge(config.sessionSecret, { id: proof, sid, name: purpose }),
      { ...sessionCookieOptions, maxAge: 300 });
    await recordAuthEvent("OTP requested", null, auditIp);
    await adminRateLimiter().clear(key).catch(() => undefined);
    redirect("/admin/login?step=" + channel);
  }
  await revokeSessions({ token: cookieStore.get(sessionCookie)?.value });
  const token = await issueSession(config, requestHeaders.get("user-agent") ?? "", null);
  cookieStore.set(sessionCookie, token, sessionCookieOptions);
  await recordAuthEvent("login succeeded", null, auditIp);

  await adminRateLimiter().clear(key).catch(() => undefined);
  redirect("/admin");
}

export async function verifyLoginCode(formData: FormData) {
  const config = ownerConfig();
  const requestHeaders = await headers();
  if (!config || requestHeaders.get("origin") !== config.origin) redirect("/admin/login?error=origin");
  const ip = trustedClientIp(requestHeaders);
  if (!ip) redirect("/admin/login?error=unavailable");
  const cookieStore = await cookies();
  const challenge = await readPhoneChallenge(config.sessionSecret, cookieStore.get(loginOtpCookie)?.value);
  const verification = await loginVerification().catch(() => null);
  if (!verification) redirect("/admin/login?error=expired");
  const { channel, revision, recipient } = verification;
  const purpose = channel + "-login";
  const agent = requestHeaders.get("user-agent") ?? "";
  const storedHash = config.password ? config.passwordHash : await activePasswordHash(config.passwordHash).catch(() => null);
  if (!challenge || challenge.name !== purpose || storedHash === null ||
    challenge.id !== limitKey(config.sessionSecret, purpose, revision, agent, storedHash)) {
    redirect("/admin/login?error=expired");
  }
  const count = await adminRateLimiter().record(limitKey(config.sessionSecret, channel + "-check", challenge.sid), 15 * 60 * 1000).catch(() => Infinity);
  if (count > 5) {
    cookieStore.delete(loginOtpCookie);
    redirect("/admin/login?error=expired");
  }
  const code = formData.get("code");
  const valid = typeof code === "string" && /^\d{4,10}$/.test(code) && (channel === "email"
    ? await verifyEmailLoginCode(challenge.sid, code, config.sessionSecret)
    : await checkOwnerCode(challenge.sid, recipient, code, "login"));
  if (!valid) {
    await recordAuthEvent("OTP failed", null, limitKey(config.sessionSecret, "audit-ip", ip));
    redirect("/admin/login?step=" + channel + "&error=code");
  }
  cookieStore.delete(loginOtpCookie);
  await revokeSessions({ token: cookieStore.get(sessionCookie)?.value });
  const token = await issueSession({ ...config, loginOtpRevision: revision }, agent, null);
  cookieStore.set(sessionCookie, token, sessionCookieOptions);
  await recordAuthEvent("login succeeded", null, limitKey(config.sessionSecret, "audit-ip", ip));
  redirect("/admin");
}
