import { createHash, createHmac } from "node:crypto";
import { argon2id, hash, needsRehash, verify } from "argon2";

const settings = { type: argon2id, memoryCost: 65_536, timeCost: 3, parallelism: 1 } as const;
const common = new Set(["password1234", "password123!", "123456789012", "qwertyuiop123", "letmeinplease", "adminpassword", "changeme123!"]);

export function usablePepper(value = process.env.PASSWORD_PEPPER) {
  return value && /^[a-f0-9]{64}$/i.test(value) ? value : null;
}

function peppered(password: string, pepper: string) {
  return createHmac("sha256", Buffer.from(pepper, "hex")).update(password.normalize("NFKC")).digest();
}

export function upgradePasswordHash(password: string, pepper: string) {
  return hash(peppered(password, pepper), settings);
}

export function passwordHashNeedsUpgrade(stored: string) {
  return !stored.startsWith("$argon2id$") || needsRehash(stored, settings);
}

export async function verifyArgonPassword(password: string, stored: string, pepper: string) {
  if (!stored.startsWith("$argon2id$")) return false;
  return verify(stored, peppered(password, pepper)).catch(() => false);
}

export async function provisionPasswordHash(password: string, pepper: string, request = fetch) {
  if (!usablePepper(pepper)) throw new Error("Configure a 32-byte password pepper.");
  const normalized = password.normalize("NFKC");
  const length = [...normalized].length;
  if (length < 12 || length > 128 || common.has(normalized.toLowerCase())) {
    throw new Error("Choose an uncommon password between 12 and 128 characters.");
  }
  const digest = createHash("sha1").update(normalized).digest("hex").toUpperCase();
  const response = await request(`https://api.pwnedpasswords.com/range/${digest.slice(0, 5)}`, {
    headers: { "Add-Padding": "true" }, cache: "no-store", signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("The breached-password check is unavailable.");
  const entries = (await response.text()).split(/\r?\n/);
  if (entries.some((line) => {
    const [suffix, count] = line.split(":");
    return suffix === digest.slice(5) && Number(count) > 0;
  })) throw new Error("Choose a password outside known breaches.");
  return upgradePasswordHash(normalized, pepper);
}
