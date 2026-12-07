import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export async function hashAdminPassword(password: string): Promise<string> {
  if (typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") < 12 ||
      Buffer.byteLength(password, "utf8") > 1024) {
    throw new Error("Password must be between 12 and 1024 bytes.");
  }

  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEY_LENGTH);

  return `scrypt:v1:${salt.toString("hex")}:${(key as Buffer).toString("hex")}`;
}

export async function verifyAdminPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") > 1024 ||
      typeof storedHash !== "string") return false;

  const match = /^scrypt:v1:([a-f0-9]{32}):([a-f0-9]{128})$/.exec(storedHash);
  if (!match) return false;

  const salt = Buffer.from(match[1], "hex");
  const expected = Buffer.from(match[2], "hex");
  const actual = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;

  return timingSafeEqual(actual, expected);
}