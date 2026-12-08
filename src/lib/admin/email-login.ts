import "server-only";

import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";
import { adminRateLimiter } from "./rate-limiter.ts";

export function ownerEmailOtpEnabled() {
  return process.env.ADMIN_EMAIL_OTP_ENABLED === "true";
}

export async function sendEmailLoginCode(email: string, secret: string) {
  const host = process.env.BREVO_SMTP_HOST?.trim();
  const port = Number(process.env.BREVO_SMTP_PORT);
  const login = process.env.BREVO_SMTP_LOGIN?.trim();
  const smtpKey = process.env.BREVO_SMTP_KEY?.trim();
  const from = process.env.ADMIN_EMAIL_OTP_FROM?.trim();
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !login || !smtpKey || !from) return null;
  const id = randomBytes(24).toString("hex");
  const code = randomInt(100_000, 1_000_000).toString();
  try {
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port === 587,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
      auth: { user: login, pass: smtpKey },
    });
    await transport.sendMail({
      from,
      to: email,
      subject: "Your Kanchan Clinic sign-in code",
      text: "Your sign-in code is " + code + ". It expires in five minutes. If you did not request it, you can ignore this email.",
    });
    return id + "." + digest(secret, id, code).toString("hex");
  } catch (error) {
    console.error("Email OTP delivery failed:", error instanceof Error ? error.message : "Unknown SMTP error");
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
