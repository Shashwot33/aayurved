export type OwnerConfig = {
  email: string;
  username?: string;
  passwordHash: string;
  sessionSecret: string;
  origin: string;
  password?: string;
  loginOtpRevision?: string;
  googleIdentity?: string;
};

let reportedProductionPassword = false;

export function ownerLoginOtpEnabled() {
  return process.env.ADMIN_LOGIN_OTP_ENABLED === "true";
}

export function ownerConfig(
  env: NodeJS.ProcessEnv = process.env,
): OwnerConfig | null {
  const password = env.ADMIN_PASSWORD || undefined;
  if (password && env.NODE_ENV === "production") {
    if (!reportedProductionPassword) {
      console.error("ADMIN_PASSWORD is supported only in development. Configure a hashed owner password for production.");
      reportedProductionPassword = true;
    }
    return null;
  }
  const email = password ? "owner@localhost.test" : env.ADMIN_OWNER_EMAIL?.trim().toLowerCase();
  const username = env.ADMIN_OWNER_USERNAME?.trim().toLowerCase();
  const passwordHash = env.ADMIN_OWNER_PASSWORD_HASH?.trim() ?? "";
  const sessionSecret = (password ? env.SESSION_SECRET : env.ADMIN_OWNER_SESSION_SECRET)?.trim();
  const baseUrl = env.APP_BASE_URL?.trim() || (password && env.NODE_ENV === "development" ? "http://localhost:3000" : undefined);

  if (
    (username ? !/^[a-z0-9][a-z0-9._-]{1,63}$/.test(username) :
      !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
    (password ? Buffer.byteLength(password) > 1024 : !/^(?:scrypt:v1:[a-f0-9]{32}:[a-f0-9]{128}|\$argon2id\$v=19\$m=\d+,t=\d+,p=\d+\$[\w+/]+\$[\w+/]+)$/.test(passwordHash)) ||
    !sessionSecret ||
    !/^[a-f0-9]{64}$/.test(sessionSecret) ||
    !baseUrl
  ) return null;

  try {
    const url = new URL(baseUrl);
    const localHttp = url.protocol === "http:" && url.hostname === "localhost" &&
      (env.NODE_ENV === "development" || Boolean(password));
    if (
      (url.protocol !== "https:" && !localHttp) ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      url.username ||
      url.password
    ) return null;

    return {
      email: email ?? "",
      ...(username ? { username } : {}),
      passwordHash,
      ...(password ? { password } : {}),
      sessionSecret,
      origin: url.origin,
    };
  } catch {
    return null;
  }
}
