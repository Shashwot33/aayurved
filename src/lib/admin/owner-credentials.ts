import { createHash, timingSafeEqual } from "node:crypto";
import type { OwnerConfig } from "./owner-config.ts";
import { verifyAdminPassword } from "./password.ts";
import { usablePepper, verifyArgonPassword } from "./argon-password.ts";

export async function verifyOwnerCredentials(
  config: OwnerConfig | null,
  email: unknown,
  password: unknown,
): Promise<boolean> {
  if (
    !config ||
    ((!config.password || config.username) && (typeof email !== "string" || email.length > 254)) ||
    typeof password !== "string" ||
    Buffer.byteLength(password, "utf8") > 1024
  ) return false;

  const digest = (value: string) => createHash("sha256").update(value).digest();
  const identityMatches = config.password && !config.username || timingSafeEqual(
    digest((email as string).trim().toLowerCase()), digest(config.username ?? config.email),
  );

  if (config.password) {
    return timingSafeEqual(digest(password), digest(config.password)) && identityMatches;
  }
  const candidate = identityMatches ? password : "dummy-password-for-unrecognized-owner";
  const pepper = usablePepper();
  const passwordMatches = config.passwordHash.startsWith("$argon2id$")
    ? pepper !== null && await verifyArgonPassword(candidate, config.passwordHash, pepper)
    : await verifyAdminPassword(candidate, config.passwordHash);

  return identityMatches && passwordMatches;
}
