import "server-only";
import { checkDemoWhatsAppCode, sendDemoWhatsAppCode, whatsappDemoEnabled } from "./whatsapp-demo.ts";

export function ownerSmsEnabled() {
  return process.env.ADMIN_OWNER_SMS_DISABLED !== "true";
}

function config(channel: "sms" | "whatsapp" = "sms") {
  if (channel === "sms" && !ownerSmsEnabled()) return null;
  const service = process.env.TWILIO_VERIFY_SERVICE_SID;
  const key = process.env.TWILIO_VERIFY_API_KEY;
  const secret = process.env.TWILIO_VERIFY_API_SECRET;
  if (!service || !/^VA[a-f\d]{32}$/i.test(service) || !key || !/^SK[a-f\d]{32}$/i.test(key) || !secret) return null;
  return { service, key, secret };
}

export function ownerSmsConfigured() {
  return Boolean(config());
}

async function verifyRequest(endpoint: "Verifications" | "VerificationCheck", params: Record<string, string>, channel: "sms" | "whatsapp") {
  const settings = config(channel);
  if (!settings) return null;
  try {
    const response = await fetch(`https://verify.twilio.com/v2/Services/${settings.service}/${endpoint}`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Basic " + Buffer.from(settings.key + ":" + settings.secret).toString("base64") },
      body: new URLSearchParams(params),
    });
    if (!response.ok) return null;
    return await response.json() as { sid?: string; status?: string; to?: string };
  } catch {
    return null;
  }
}

export async function sendOwnerCode(phone: string, channel: "sms" | "whatsapp" = "sms") {
  if (channel === "whatsapp" && whatsappDemoEnabled()) return sendDemoWhatsAppCode(phone);
  const result = await verifyRequest("Verifications", { To: phone, Channel: channel }, channel);
  return result?.status === "pending" && result.to === phone && result.sid && /^VE[a-f\d]{32}$/i.test(result.sid)
    ? result.sid : null;
}

export async function checkOwnerCode(verification: string, phone: string, code: string, channel: "sms" | "whatsapp" = "sms") {
  if (channel === "whatsapp" && whatsappDemoEnabled()) return checkDemoWhatsAppCode(verification, phone, code);
  const result = await verifyRequest("VerificationCheck", { VerificationSid: verification, Code: code }, channel);
  return result?.status === "approved" && result.to === phone;
}

export async function sendOwnerDeviceNotice(phone: string) {
  const settings = config();
  const account = process.env.TWILIO_ACCOUNT_SID;
  const service = process.env.TWILIO_MESSAGING_SERVICE_SID;
  if (!settings || !account || !/^AC[a-f\d]{32}$/i.test(account) || !service || !/^MG[a-f\d]{32}$/i.test(service)) {
    return false;
  }
  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${account}/Messages.json`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(5000),
      headers: { Authorization: "Basic " + Buffer.from(settings.key + ":" + settings.secret).toString("base64") },
      body: new URLSearchParams({
        To: phone, MessagingServiceSid: service,
        Body: "Kanchan admin: Your owner account signed in from a new browser. Contact the clinic if this was unexpected.",
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
