import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export function trustedClientIp(headers: Headers) {
  if (process.env.NODE_ENV !== "production") return "127.0.0.1";
  // Render's Cloudflare ingress overwrites this header. Never use a forwarded chain.
  const ip = headers.get("cf-connecting-ip")?.trim() ?? "";
  return isIP(ip) ? ip : null;
}

export function limitKey(secret: string, kind: string, ...values: string[]) {
  const digest = createHmac("sha256", Buffer.from(secret, "hex")).update(JSON.stringify(values)).digest("hex");
  return `kanchan:auth:${kind}:${digest}`;
}

export async function verifyChallenge(form: FormData, ip: string, action: string, hostname: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret && process.env.NODE_ENV !== "production") return true;
  const response = form.get("cf-turnstile-response");
  if (!secret || typeof response !== "string" || !response || response.length > 2048) return false;
  try {
    const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: new URLSearchParams({ secret, response, remoteip: ip }),
      cache: "no-store", signal: AbortSignal.timeout(3000),
    });
    if (!result.ok) return false;
    const verification = await result.json();
    return verification.success === true && verification.action === action && verification.hostname === hostname;
  } catch {
    return false;
  }
}
