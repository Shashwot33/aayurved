import "server-only";
import pg from "pg";
import { databaseOptions } from "../db/config.ts";
import { formInteger, formNprPrice, formText } from "./edit-fields.ts";
import { adminWritesEnabled, requireStaff, type StaffAccess } from "./security.ts";

export type AdminPackage = {
  id: string;
  slug: string;
  name: string;
  duration_label: string;
  price_minor: number;
  home_description: string;
  catalog_description: string;
  summary: string;
  display_order: number;
  published: boolean;
  edit_version: number;
};

export type PackageEditResult =
  | { status: "saved"; version: number }
  | { status: "denied" | "disabled" | "invalid" | "missing" | "conflict" | "unavailable" };

const columns = "id, slug, name, duration_label, price_minor, home_description, catalog_description, summary, display_order, published, edit_version";
let pool: pg.Pool | undefined;

function packagePool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({ ...databaseOptions("DATABASE_PACKAGE_WRITER_URL"), max: 3, allowExitOnIdle: true });
    pool.on("error", () => console.error("Idle package writer connection failed."));
  }
  return pool;
}

export async function listAdminPackages(access: StaffAccess): Promise<AdminPackage[]> {
  requireStaff(access);
  const { rows } = await packagePool().query<AdminPackage>(
    `SELECT ${columns} FROM catalog.packages ORDER BY display_order, id`,
  );
  return rows;
}

export async function findAdminPackage(access: StaffAccess, id: string): Promise<AdminPackage | null> {
  requireStaff(access);
  if (!id || id.length > 255 || id.includes("\0")) return null;
  const { rows } = await packagePool().query<AdminPackage>(
    `SELECT ${columns} FROM catalog.packages WHERE id = $1`, [id],
  );
  return rows[0] ?? null;
}

export function parsePackageEdit(form: unknown) {
  if (!(form instanceof FormData)) return null;
  const name = formText(form, "name");
  const duration = formText(form, "duration");
  const homeDescription = formText(form, "homeDescription");
  const catalogDescription = formText(form, "catalogDescription");
  const summary = formText(form, "summary");
  const price = formNprPrice(formText(form, "price"));
  const order = formInteger(formText(form, "order"), 2147483647);
  const version = formInteger(formText(form, "version"), 2147483646);
  const published = formText(form, "published");

  if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name) ||
      !duration || duration.length > 120 || /[\u0000-\u001f\u007f]/.test(duration) ||
      !homeDescription || !catalogDescription || !summary ||
      [homeDescription, catalogDescription, summary].some((text) => text.length > 5000 || text.includes("\0")) ||
      price === null || order === null || version === null ||
      (published !== "true" && published !== "false")) return null;

  return { name, duration, price, homeDescription, catalogDescription, summary, order, version, published: published === "true" };
}

function auditValues(row: AdminPackage) {
  return {
    name: row.name, duration: row.duration_label, priceMinor: row.price_minor,
    homeDescription: row.home_description, catalogDescription: row.catalog_description,
    summary: row.summary, displayOrder: row.display_order, published: row.published,
    version: row.edit_version,
  };
}

export async function submitPackageEdit(access: StaffAccess, origin: string | null, id: string, form: unknown): Promise<PackageEditResult> {
  if (access.status !== "authorized" || access.origin !== origin) return { status: "denied" };
  if (!adminWritesEnabled()) return { status: "disabled" };
  const edit = parsePackageEdit(form);
  if (!edit || typeof id !== "string" || !id || id.length > 255 || id.includes("\0")) return { status: "invalid" };

  let client: pg.PoolClient | undefined;
  let releaseError = false;
  try {
    client = await packagePool().connect();
    await client.query("BEGIN");
    const { rows: [previous] } = await client.query<AdminPackage>(
      `SELECT ${columns} FROM catalog.packages WHERE id = $1 FOR UPDATE`, [id],
    );
    if (!previous || previous.edit_version !== edit.version) {
      await client.query("ROLLBACK");
      return { status: previous ? "conflict" : "missing" };
    }

    const { rows: [updated] } = await client.query<AdminPackage>(`
      UPDATE catalog.packages
      SET name = $2, duration_label = $3, price_minor = $4,
          home_description = $5, catalog_description = $6, summary = $7,
          display_order = $8, published = $9, edit_version = edit_version + 1
      WHERE id = $1
      RETURNING ${columns}
    `, [id, edit.name, edit.duration, edit.price, edit.homeDescription, edit.catalogDescription,
      edit.summary, edit.order, edit.published]);
    const operation = previous.published === updated.published ? "update" : updated.published ? "publish" : "unpublish";
    await client.query(`
      INSERT INTO catalog.therapy_audit (package_id, actor_subject, operation, previous_values, new_values)
      VALUES ($1, $2, $3, $4, $5)
    `, [id, access.subject, operation, auditValues(previous), auditValues(updated)]);
    await client.query("COMMIT");
    return { status: "saved", version: updated.edit_version };
  } catch {
    if (client) await client.query("ROLLBACK").catch(() => { releaseError = true; });
    return { status: "unavailable" };
  } finally {
    client?.release(releaseError);
  }
}
