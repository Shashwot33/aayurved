import "server-only";

export function ownerSmsEnabled() {
  return process.env.ADMIN_OWNER_SMS_DISABLED !== "true";
}

function config() {
  if (!ownerSmsEnabled()) return null;
  const service = process.env.TWILIO_VERIFY_SERVICE_SID;
  const key = process.env.TWILIO_VERIFY_API_KEY;
  const secret = process.env.TWILIO_VERIFY_API_SECRET;
  if (!service || !/^VA[a-f\d]{32}$/i.test(service) || !key || !/^SK[a-f\d]{32}$/i.test(key) || !secret) return null;
  return { service, key, secret };
}

export function ownerSmsConfigured() {
  return Boolean(config());
}

async function verifyRequest(endpoint: "Verifications" | "VerificationCheck", params: Record<string, string>) {
  const settings = config();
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

export async function sendOwnerCode(phone: string) {
  const result = await verifyRequest("Verifications", { To: phone, Channel: "sms" });
  return result?.status === "pending" && result.to === phone && result.sid && /^VE[a-f\d]{32}$/i.test(result.sid)
    ? result.sid : null;
}

export async function checkOwnerCode(verification: string, phone: string, code: string) {
  const result = await verifyRequest("VerificationCheck", { VerificationSid: verification, Code: code });
  return result?.status === "approved" && result.to === phone;
}
