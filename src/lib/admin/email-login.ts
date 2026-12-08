import "server-only";

import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { adminRateLimiter } from "./rate-limiter.ts";

export function ownerEmailOtpEnabled() {
  return process.env.ADMIN_EMAIL_OTP_ENABLED === "true";
}

export async function sendEmailLoginCode(email: string, secret: string) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.ADMIN_EMAIL_OTP_FROM?.trim();
  if (!apiKey || !from) return null;
  const id = randomBytes(24).toString("hex");
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: "Bearer " + apiKey, "Content-Type": "application/json",
        "Idempotency-Key": "admin-email-login/" + id,
      },
      body: JSON.stringify({
        from, to: [email], subject: "Your Kanchan Clinic sign-in code",
        text: "Your sign-in code is " + code + ". It expires in five minutes. If you did not request it, you can ignore this email.",
      }),
    });
    return response.ok ? id + "." + digest(secret, id, code).toString("hex") : null;
  } catch {
    return null;
  }
}

function digest(secret: string, id: string, code: string) {
  return createHmac("sha256", Buffer.from(secret, "hex")).update("email-login:" + id + ":" + code).digest();
}

export async function verifyEmailLoginCode(challenge: string, code: string, secret: string) {
  if (!/^[a-f0-9]{48}\.[a-f0-9]{64}$/.test(challenge) || !/^\d{6}$/.test(code)) return false;
  const [id, expected] = challenge.split(".");
  if (!timingSafeEqual(digest(secret, id, code), Buffer.from(expected, "hex"))) return false;
  const replayKey = "kanchan:auth:email-login-used:" + id;
  return await adminRateLimiter().record(replayKey, 5 * 60 * 1000).catch(() => Infinity) === 1;
}
