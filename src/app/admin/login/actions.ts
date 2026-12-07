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
  const pepper = usablePepper();
  if (!config.password && typeof password === "string" && pepper && passwordHashNeedsUpgrade(storedHash)) {
    await storePasswordUpgrade(config.passwordHash, storedHash, await upgradePasswordHash(password, pepper));
  }
  await revokeSessions({ token: cookieStore.get(sessionCookie)?.value });
  const token = await issueSession(config, requestHeaders.get("user-agent") ?? "", null);
  cookieStore.set(sessionCookie, token, sessionCookieOptions);
  await recordAuthEvent("login succeeded", null, auditIp);

  await adminRateLimiter().clear(key).catch(() => undefined);
  redirect("/admin");
}
