import "server-only";

export function ownerSmsEnabled() {
  return process.env.ADMIN_OWNER_SMS_DISABLED !== "true";
}

function config(purpose: "registration" | "login" = "registration") {
  if (purpose === "registration" && !ownerSmsEnabled()) return null;
  const service = process.env.TWILIO_VERIFY_SERVICE_SID;
  const key = process.env.TWILIO_VERIFY_API_KEY;
  const secret = process.env.TWILIO_VERIFY_API_SECRET;
  if (!service || !/^VA[a-f\d]{32}$/i.test(service)) return null;
  if (key && /^SK[a-f\d]{32}$/i.test(key) && secret) return { service, key, secret };
  const account = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_VERIFY_TRIAL_AUTH_TOKEN;
  if (purpose === "login" && process.env.NODE_ENV === "development" &&
    /^http:\/\/localhost(?::\d+)?\/?$/.test(process.env.APP_BASE_URL ?? "") &&
    account && /^AC[a-f\d]{32}$/i.test(account) && token && /^[a-f\d]{32}$/i.test(token)) {
    return { service, key: account, secret: token };
  }
  return null;
}

export function ownerSmsConfigured() {
  return Boolean(config());
}

async function verifyRequest(endpoint: "Verifications" | "VerificationCheck", params: Record<string, string>, purpose: "registration" | "login") {
  const settings = config(purpose);
  if (!settings) return null;
  try {
    const response = await fetch(`https://verify.twilio.com/v2/Services/${settings.service}/${endpoint}`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Basic " + Buffer.from(settings.key + ":" + settings.secret).toString("base64") },
      body: new URLSearchParams(params),
    });
    if (!response.ok) {
      if (process.env.NODE_ENV === "development") {
        const error = await response.json().catch(() => null) as { code?: number } | null;
        console.error("Twilio Verify request rejected", response.status, Number.isInteger(error?.code) ? error?.code : "");
      }
      return null;
    }
    return await response.json() as { sid?: string; status?: string; to?: string };
  } catch {
    return null;
  }
}

export async function sendOwnerCode(phone: string, purpose: "registration" | "login" = "registration") {
  const result = await verifyRequest("Verifications", { To: phone, Channel: "sms" }, purpose);
  return result?.status === "pending" && result.to === phone && result.sid && /^VE[a-f\d]{32}$/i.test(result.sid)
    ? result.sid : null;
}

export async function checkOwnerCode(verification: string, phone: string, code: string, purpose: "registration" | "login" = "registration") {
  const result = await verifyRequest("VerificationCheck", { VerificationSid: verification, Code: code }, purpose);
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
