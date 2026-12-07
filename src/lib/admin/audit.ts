import "server-only";
import pg from "pg";
import { databaseOptions } from "../db/config.ts";
import { requireStaff, type StaffAccess } from "./security.ts";

const PAGE_SIZE = 25;
const MAX_BIGINT = BigInt("9223372036854775807");

type AuditValues = {
  name: string | null;
  description: string | null;
  priceMinor: number | null;
  displayOrder: number | null;
  published: boolean | null;
  duration: string | null;
  homeDescription: string | null;
  catalogDescription: string | null;
  summary: string | null;
};

type AuditEvent = {
  id: string;
  recorded_at: Date;
  actor_subject: string;
  operation: "update" | "publish" | "unpublish";
  therapy_id: string | null;
  package_id: string | null;
  previous_values: AuditValues;
  new_values: AuditValues;
};

let pool: pg.Pool | undefined;

export function auditCursor(value: unknown): string | null {
  if (typeof value !== "string" || !/^[1-9][0-9]{0,18}$/.test(value)) return null;
  return BigInt(value) <= MAX_BIGINT ? value : null;
}

export async function listCatalogHistory(access: StaffAccess, before?: string) {
  requireStaff(access);
  const cursor = auditCursor(before);
  if (before !== undefined && !cursor) throw new Error("Invalid audit cursor.");
  if (!pool) {
    pool = new pg.Pool({ ...databaseOptions("DATABASE_AUDIT_URL"), max: 2, allowExitOnIdle: true });
    pool.on("error", () => console.error("Idle audit reader connection failed."));
  }

  // The identity key is unique even when multiple audit events share a timestamp.
  const { rows } = await pool.query<AuditEvent>(
    `SELECT id, recorded_at, actor_subject, operation, therapy_id, package_id, previous_values, new_values
     FROM catalog.staff_catalog_history
     ${cursor ? "WHERE id < $2::bigint" : ""}
     ORDER BY id DESC
     LIMIT $1`,
    cursor ? [PAGE_SIZE + 1, cursor] : [PAGE_SIZE + 1],
  );
  const events = rows.slice(0, PAGE_SIZE);
  return { events, next: rows.length > PAGE_SIZE ? events[PAGE_SIZE - 1].id : null };
}
