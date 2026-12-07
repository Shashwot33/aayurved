import { SignJWT, jwtVerify } from "jose";

const ISSUER = "kanchan-owner-admin";
const AUDIENCE = "kanchan-admin-session";

function sessionKey(secret: string): Uint8Array {
  if (typeof secret !== "string" || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error("A 32-byte session secret is required.");
  }

  return Uint8Array.from(
    secret.match(/.{2}/g)!,
    (byte) => Number.parseInt(byte, 16),
  );
}

export async function createOwnerSession(secret: string): Promise<string> {
  return new SignJWT({ role: "owner" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setSubject("owner")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(sessionKey(secret));
}

export async function verifyOwnerSession(
  token: string | undefined,
  secret: string,
): Promise<boolean> {
  if (!token || typeof token !== "string") return false;

  try {
    const { payload } = await jwtVerify(token, sessionKey(secret), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    });

    return payload.sub === "owner" && payload.role === "owner";
  } catch {
    return false;
  }
}