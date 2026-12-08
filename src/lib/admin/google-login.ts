import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, EncryptJWT, jwtDecrypt, jwtVerify } from "jose";
import { ownerConfig, ownerLoginOtpEnabled } from "./owner-config.ts";
import { ownerEmailOtpEnabled } from "./email-login.ts";

const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
export const googleChallengeCookie = "__Host-admin-google";
export const googleChallengeOptions = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge: 300 };

export function adminGoogleConfig() {
  const owner = ownerConfig();
  const clientId = process.env.ADMIN_GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.ADMIN_GOOGLE_CLIENT_SECRET?.trim();
  const email = process.env.ADMIN_GOOGLE_ALLOWED_EMAIL?.trim().toLowerCase();
  if (!owner || ownerLoginOtpEnabled() || ownerEmailOtpEnabled() || !clientId || !/^[\w.-]+\.apps\.googleusercontent\.com$/.test(clientId) ||
    !clientSecret || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return {
    clientId, clientSecret, email,
    owner: { ...owner, googleIdentity: JSON.stringify([clientId, email]) },
    redirectUri: owner.origin + "/admin/login/google/callback",
  };
}

type GoogleConfig = NonNullable<ReturnType<typeof adminGoogleConfig>>;

export async function startGoogleAuthorization(config: GoogleConfig) {
  const state = randomBytes(32).toString("base64url");
  const nonce = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = await new EncryptJWT({ state, nonce, verifier })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setAudience("kanchan-admin-google").setExpirationTime("5m")
    .encrypt(Buffer.from(config.owner.sessionSecret, "hex"));
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: config.clientId, redirect_uri: config.redirectUri, response_type: "code",
    scope: "openid email", state, nonce, prompt: "select_account",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
  }).toString();
  return { url, challenge };
}

export async function verifyGoogleAuthorization(config: GoogleConfig, cookie: string, state: string, code: string) {
  const { payload: challenge } = await jwtDecrypt(cookie, Buffer.from(config.owner.sessionSecret, "hex"), {
    keyManagementAlgorithms: ["dir"], contentEncryptionAlgorithms: ["A256GCM"], audience: "kanchan-admin-google",
  });
  if (challenge.state !== state || typeof challenge.verifier !== "string" || typeof challenge.nonce !== "string") return false;

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({
      code, client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: config.redirectUri,
      grant_type: "authorization_code", code_verifier: challenge.verifier,
    }),
  });
  if (!response.ok) return false;
  const body = await response.json() as { id_token?: unknown };
  if (typeof body.id_token !== "string") return false;
  const { payload } = await jwtVerify(body.id_token, keys, {
    algorithms: ["RS256"], issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: config.clientId, maxTokenAge: "5m", requiredClaims: ["exp", "sub", "nonce"],
  });
  const domain = config.email.split("@")[1];
  return (domain === "gmail.com" || payload.hd === domain) &&
    payload.nonce === challenge.nonce && Boolean(payload.sub) && payload.email_verified === true &&
    (payload.azp === undefined || payload.azp === config.clientId) &&
    typeof payload.email === "string" && payload.email.toLowerCase() === config.email;
}
