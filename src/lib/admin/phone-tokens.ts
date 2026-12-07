import "server-only";

import { EncryptJWT, SignJWT, jwtDecrypt, jwtVerify } from "jose";

function key(secret: string) {
  return Buffer.from(secret, "hex");
}

export const phoneChallengeCookie = "__Host-owner-phone-challenge";
export type PhoneChallenge = { id: string; sid: string; name: string };

export async function signPhoneChallenge(secret: string, challenge: PhoneChallenge) {
  return new EncryptJWT(challenge).setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setAudience("kanchan-phone-challenge").setExpirationTime("5m").encrypt(key(secret));
}

export async function readPhoneChallenge(secret: string, token: string | undefined): Promise<PhoneChallenge | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtDecrypt(token, key(secret), {
      keyManagementAlgorithms: ["dir"], contentEncryptionAlgorithms: ["A256GCM"], audience: "kanchan-phone-challenge",
    });
    if (typeof payload.id === "string" && typeof payload.sid === "string" && typeof payload.name === "string") {
      return { id: payload.id, sid: payload.sid, name: payload.name };
    }
  } catch {
    // Invalid or expired challenge.
  }
  return null;
}

export async function signPhoneSession(secret: string, id: string) {
  return new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setAudience("kanchan-phone-owner").setSubject(id).setExpirationTime("1h").sign(key(secret));
}

export async function readPhoneSession(secret: string, token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      algorithms: ["HS256"], audience: "kanchan-phone-owner",
    });
    return payload.sub && /^[a-f0-9-]{36}$/.test(payload.sub) ? payload.sub : null;
  } catch {
    return null;
  }
}
