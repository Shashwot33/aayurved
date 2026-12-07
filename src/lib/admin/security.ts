import "server-only";

export type AuthSettings = {
  domain: string;
  clientId: string;
  clientSecret: string;
  secret: string;
  origin: string;
  subjects: ReadonlySet<string>;
};

export type StaffAccess =
  | { status: "unavailable" | "anonymous" | "forbidden" }
  | { status: "authorized"; subject: string; name: string; origin: string };

export function authSettings(env: NodeJS.ProcessEnv = process.env): AuthSettings | null {
  const domain = env.AUTH0_DOMAIN?.trim();
  const clientId = env.AUTH0_CLIENT_ID?.trim();
  const clientSecret = env.AUTH0_CLIENT_SECRET?.trim();
  const secret = env.AUTH0_SECRET?.trim();
  const subjects = env.ADMIN_AUTH0_SUBJECTS?.split(",").map((subject) => subject.trim());

  if (!domain || !/^[a-z0-9.-]+$/i.test(domain) || !domain.includes(".") ||
      !clientId || !clientSecret || !secret || !/^[a-f0-9]{64}$/i.test(secret) ||
      subjects?.length !== 1 || subjects.some((subject) => !/^[^\s,]{1,255}$/.test(subject))) return null;

  try {
    const base = new URL(env.APP_BASE_URL ?? "");
    const issuer = new URL("https://" + domain);
    if (base.protocol !== "https:" || base.pathname !== "/" || base.username ||
        base.password || base.search || base.hash || issuer.hostname !== domain.toLowerCase()) return null;
    return { domain, clientId, clientSecret, secret, origin: base.origin, subjects: new Set(subjects) };
  } catch {
    return null;
  }
}

export function isStaffSubject(settings: AuthSettings, subject: unknown): subject is string {
  return typeof subject === "string" && settings.subjects.has(subject);
}

export function requireStaff(access: StaffAccess): asserts access is Extract<StaffAccess, { status: "authorized" }> {
  if (access.status !== "authorized") throw new Error("Staff authorization is required.");
}

export async function resolveStaff(
  settings: AuthSettings | null,
  readUser: () => Promise<{ sub?: unknown; name?: unknown } | undefined>,
): Promise<StaffAccess> {
  if (!settings) return { status: "unavailable" };
  try {
    const user = await readUser();
    if (!user) return { status: "anonymous" };
    if (!isStaffSubject(settings, user.sub)) return { status: "forbidden" };
    return {
      status: "authorized",
      subject: user.sub,
      name: typeof user.name === "string" && user.name.trim() ? user.name : user.sub,
      origin: settings.origin,
    };
  } catch {
    return { status: "unavailable" };
  }
}

export function adminWritesEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.ADMIN_WRITES_ENABLED === "true" && env.CATALOG_SOURCE === "database";
}
