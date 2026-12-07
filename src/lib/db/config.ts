import type { ClientConfig } from "pg";

type DatabaseVariable =
  | "DATABASE_URL"
  | "DATABASE_ADMIN_URL"
  | "TEST_DATABASE_URL"
  | "DATABASE_WRITER_URL"
  | "DATABASE_AUDIT_URL"
  | "DATABASE_PACKAGE_WRITER_URL"
  | "DATABASE_CONTENT_URL"
  | "DATABASE_CONTENT_WRITER_URL"
  | "DATABASE_OWNER_ACCOUNTS_URL";

export class CatalogDatabaseError extends Error {
  readonly code: "not_configured" | "invalid_config" | "unavailable";

  constructor(code: CatalogDatabaseError["code"], message: string) {
    super(message);
    this.name = "CatalogDatabaseError";
    this.code = code;
  }
}

export function databaseOptions(variable: DatabaseVariable): ClientConfig {
  const connectionString = process.env[variable]?.trim();
  if (!connectionString) {
    throw new CatalogDatabaseError("not_configured", `${variable} is not configured.`);
  }

  try {
    const url = new URL(connectionString);
    if (!["postgres:", "postgresql:"].includes(url.protocol) ||
        !url.hostname || url.pathname.length <= 1) {
      throw new Error();
    }
  } catch {
    throw new CatalogDatabaseError("invalid_config", `${variable} must be a PostgreSQL URL with a host and database.`);
  }

  return { connectionString, connectionTimeoutMillis: 3000, statement_timeout: 10000, query_timeout: 12000 };
}
