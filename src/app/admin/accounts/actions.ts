"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { changeOwnerWhatsApp, inviteOwner, normalizeOwnerPhone, ownerWhatsApp, removeOwner } from "@/lib/admin/owner-accounts";
import { recordAuthEvent } from "@/lib/admin/session-store";
import { ownerConfig } from "@/lib/admin/owner-config";
import { checkOwnerCode, ownerSmsEnabled, sendOwnerCode } from "@/lib/admin/owner-sms";
import { readPhoneChallenge, signPhoneChallenge } from "@/lib/admin/phone-tokens";
import { sessionCookie, sessionCookieOptions } from "@/lib/admin/session-record";
import { adminRateLimiter } from "@/lib/admin/rate-limiter";
import { limitKey } from "@/lib/admin/sign-in-protection";

const rotationCookie = "__Host-admin-whatsapp-change";

async function requireSuperadmin() {
  const access = await getStaffAccess();
  if (access.status !== "authorized" || access.subject !== "owner" ||
      (await headers()).get("origin") !== access.origin) redirect("/admin");
}

export async function addOwnerInvitation(form: FormData) {
  await requireSuperadmin();
  if (!ownerSmsEnabled()) redirect("/admin/accounts");
  const phone = normalizeOwnerPhone(form.get("phone"));
  if (!phone) redirect("/admin/accounts?notice=phone");
  const result = await inviteOwner(phone).catch(() => null);
  if (result) await recordAuthEvent("owner invited");
  redirect("/admin/accounts?notice=" + (result === null ? "storage" : result ? "invited" : "capacity"));
}

export async function revokeOwnerInvitation(form: FormData) {
  await requireSuperadmin();
  if (!ownerSmsEnabled()) redirect("/admin/accounts");
  const id = form.get("id");
  if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id)) redirect("/admin/accounts");
  const result = await removeOwner(id).then(() => true).catch(() => false);
  if (result) await recordAuthEvent("owner removed", id);
  redirect("/admin/accounts?notice=" + (result ? "removed" : "storage"));
}

async function whatsAppChangeContext() {
  await requireSuperadmin();
  const config = ownerConfig();
  const current = await ownerWhatsApp().catch(() => null);
  const store = await cookies();
  const token = store.get(sessionCookie)?.value;
  if (!config || !current || !token) redirect("/admin/accounts?notice=whatsapp-unavailable");
  const binding = limitKey(config.sessionSecret, "whatsapp-change", token, current.revision);
  return { config, current, store, binding };
}

export async function startWhatsAppChange(form: FormData) {
  const { config, current, store, binding } = await whatsAppChangeContext();
  const phone = normalizeOwnerPhone(form.get("phone"));
  if (!phone || phone === current.phone) redirect("/admin/accounts?notice=whatsapp-phone");
  store.delete(rotationCookie);
  const count = await adminRateLimiter().record(limitKey(config.sessionSecret, "whatsapp-change-send", "owner"), 15 * 60 * 1000).catch(() => Infinity);
  const sid = count <= 5 ? await sendOwnerCode(phone, "whatsapp") : null;
  if (!sid) redirect("/admin/accounts?notice=whatsapp-unavailable");
  store.set(rotationCookie, await signPhoneChallenge(config.sessionSecret, { id: phone, sid, name: binding }),
    { ...sessionCookieOptions, maxAge: 300 });
  redirect("/admin/accounts?notice=whatsapp-pending");
}

export async function verifyWhatsAppChange(form: FormData) {
  const { config, current, store, binding } = await whatsAppChangeContext();
  const challenge = await readPhoneChallenge(config.sessionSecret, store.get(rotationCookie)?.value);
  if (!challenge || challenge.name !== binding) redirect("/admin/accounts?notice=whatsapp-expired");
  const count = await adminRateLimiter().record(limitKey(config.sessionSecret, "whatsapp-change-check", challenge.sid), 15 * 60 * 1000).catch(() => Infinity);
  if (count > 5) {
    store.delete(rotationCookie);
    redirect("/admin/accounts?notice=whatsapp-expired");
  }
  const code = form.get("code");
  if (typeof code !== "string" || !/^\d{4,10}$/.test(code) || !await checkOwnerCode(challenge.sid, challenge.id, code, "whatsapp")) {
    redirect("/admin/accounts?notice=whatsapp-code");
  }
  store.delete(rotationCookie);
  const saved = await changeOwnerWhatsApp(current, challenge.id).catch(() => false);
  if (!saved) redirect("/admin/accounts?notice=storage");
  store.delete(sessionCookie);
  redirect("/admin/login?updated=whatsapp");
}
