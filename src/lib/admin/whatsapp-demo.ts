import "server-only";

import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

type DemoCode = { phone: string; digest: Buffer; expiresAt: number; attempts: number };
const state = globalThis as typeof globalThis & { kanchanWhatsAppDemo?: Map<string, DemoCode> };
const codes = state.kanchanWhatsAppDemo ??= new Map();
const lifetime = 5 * 60 * 1000;

export function whatsappDemoEnabled() {
  if (process.env.NODE_ENV !== "development" || process.env.ADMIN_WHATSAPP_SANDBOX !== "true") return false;
  return /^http:\/\/localhost(?::\d+)?\/?$/.test(process.env.APP_BASE_URL ?? "");
}

function codeDigest(token: string, id: string, code: string) {
  return createHmac("sha256", token).update(id).update(":").update(code).digest();
}

export async function sendDemoWhatsAppCode(phone: string) {
  const { TWILIO_ACCOUNT_SID: account, TWILIO_SANDBOX_AUTH_TOKEN: token,
    TWILIO_SANDBOX_WHATSAPP_FROM: from, TWILIO_SANDBOX_CONTENT_SID: template } = process.env;
  if (!whatsappDemoEnabled() || !account || !/^AC[a-f\d]{32}$/i.test(account) ||
    !token || !/^[a-f\d]{32}$/i.test(token) || !from || !/^\+[1-9]\d{7,14}$/.test(from) ||
    !template || !/^HX[a-f\d]{32}$/i.test(template)) return null;
  const now = Date.now();
  for (const [id, entry] of codes) {
    if (entry.expiresAt <= now) codes.delete(id);
  }
  if (codes.size >= 64) return null;

  const id = "demo-" + randomBytes(24).toString("hex");
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${account}/Messages.json`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Basic " + Buffer.from(account + ":" + token).toString("base64") },
      body: new URLSearchParams({
        To: "whatsapp:" + phone,
        From: "whatsapp:" + from,
        ContentSid: template,
        ContentVariables: JSON.stringify({ "1": "Kanchan Clinic", "2": code }),
      }),
    });
    if (!response.ok) return null;
    codes.set(id, { phone, digest: codeDigest(token, id, code), expiresAt: Date.now() + lifetime, attempts: 0 });
    return id;
  } catch {
    return null;
  }
}

export function checkDemoWhatsAppCode(id: string, phone: string, code: string) {
  const token = process.env.TWILIO_SANDBOX_AUTH_TOKEN;
  const entry = codes.get(id);
  if (!whatsappDemoEnabled() || !token || !entry || entry.phone !== phone) return false;
  if (entry.expiresAt <= Date.now()) {
    codes.delete(id);
    return false;
  }
  entry.attempts += 1;
  const valid = /^\d{6}$/.test(code) && timingSafeEqual(entry.digest, codeDigest(token, id, code));
  if (valid || entry.attempts >= 5) codes.delete(id);
  return valid;
}
