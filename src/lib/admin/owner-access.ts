import type { OwnerConfig } from "./owner-config.ts";
import type { StaffAccess } from "./security.ts";
import { verifyOwnerSession } from "./session.ts";

export async function resolveOwnerAccess(
  config: OwnerConfig | null,
  token: string | undefined,
): Promise<StaffAccess> {
  if (!config) return { status: "unavailable" };
  if (!token) return { status: "anonymous" };

  const valid = await verifyOwnerSession(token, config.sessionSecret);
  if (!valid) return { status: "anonymous" };

  return {
    status: "authorized",
    subject: "owner",
    name: config.password ? "Clinic owner" : config.email,
    origin: config.origin,
  };
}