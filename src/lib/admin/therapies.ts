import "server-only";
import pg from "pg";
import { formText as value, formInteger as integer, formNprPrice } from "./edit-fields.ts";
import { databaseOptions } from "../db/config.ts";
import { requireStaff, adminWritesEnabled, type StaffAccess } from "./security.ts";

export type AdminTherapy = {
  id: string;
  category_id: string;
  slug: string | null;
  name: string;
  description: string | null;
  price_minor: number | null;
  package_id: string | null;
  display_order: number;
  published: boolean;
  edit_version: number;
};

type Update = {
  name: string;
  description: string | null;
  price: number | null;
  displayOrder: number;
  published: boolean;
  version: number;
};

export type EditResult =
  | "saved" | "denied" | "disabled" | "invalid" | "linked_price"
  | "missing" | "conflict" | "unavailable";

const columns = "id, category_id, slug, name, description, price_minor, package_id, display_order, published, edit_version";
let pool: pg.Pool | undefined;

function writerPool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({ ...databaseOptions("DATABASE_WRITER_URL"), max: 3, allowExitOnIdle: true });
    pool.on("error", () => console.error("Idle therapy writer connection failed."));
  }
  return pool;
}

export async function listAdminTherapies(access: StaffAccess): Promise<AdminTherapy[]> {
  requireStaff(access);
  const result = await writerPool().query<AdminTherapy>(`
    SELECT ${columns} FROM catalog.therapies ORDER BY category_id, display_order, id
  `);
  return result.rows;
}

export async function findAdminTherapy(access: StaffAccess, id: string): Promise<AdminTherapy | null> {
  requireStaff(access);
  const result = await writerPool().query<AdminTherapy>(`
    SELECT ${columns} FROM catalog.therapies WHERE id = $1
  `, [id]);
  return result.rows[0] ?? null;
}

export function parseTherapyEdit(form: unknown): Update | null {
  if (!(form instanceof FormData)) return null;
  const name = value(form, "name");
  const description = value(form, "description");
  const order = integer(value(form, "order"), 2147483647);
  const version = integer(value(form, "version"), 2147483646);
  const publication = value(form, "published");
  if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name) ||
      description === null || description.length > 5000 || description.includes("\0") ||
      order === null || version === null || (publication !== "true" && publication !== "false")) return null;

  let price: number | null = null;
  if (form.has("price")) {
    price = formNprPrice(value(form, "price"));
    if (price === null) return null;
  }

  return { name, description: description || null, price, displayOrder: order, version, published: publication === "true" };
}

function auditValues(row: AdminTherapy) {
  return {
    name: row.name, description: row.description, priceMinor: row.price_minor,
    displayOrder: row.display_order, published: row.published, version: row.edit_version,
  };
}

export async function submitTherapyEdit(
  access: StaffAccess,
  origin: string | null,
  id: string,
  form: FormData,
): Promise<EditResult> {
  if (access.status !== "authorized" || access.origin !== origin) return "denied";
  if (!adminWritesEnabled()) return "disabled";
  const update = parseTherapyEdit(form);
  if (!update || typeof id !== "string" || !id || id.length > 255 || id.includes("\0")) return "invalid";

  let client: pg.PoolClient | undefined;
  let releaseError = false;
  try {
    client = await writerPool().connect();
    await client.query("BEGIN");
    const { rows: [previous] } = await client.query<AdminTherapy>(
      `SELECT ${columns} FROM catalog.therapies WHERE id = $1 FOR UPDATE`, [id],
    );
    let refused: EditResult | undefined;
    if (!previous) refused = "missing";
    else if (previous.edit_version !== update.version) refused = "conflict";
    else if (previous.package_id && update.price !== null) refused = "linked_price";
    else if (!previous.package_id && update.price === null) refused = "invalid";
    if (refused) {
      await client.query("ROLLBACK");
      return refused;
    }

    const { rows: [updated] } = await client.query<AdminTherapy>(`
      UPDATE catalog.therapies
      SET name = $2, description = $3, price_minor = $4, display_order = $5,
          published = $6, edit_version = edit_version + 1
      WHERE id = $1
      RETURNING ${columns}
    `, [id, update.name, update.description, update.price, update.displayOrder, update.published]);
    const operation = previous.published === updated.published ? "update" : updated.published ? "publish" : "unpublish";
    await client.query(`
      INSERT INTO catalog.therapy_audit (therapy_id, actor_subject, operation, previous_values, new_values)
      VALUES ($1, $2, $3, $4, $5)
    `, [id, access.subject, operation, auditValues(previous), auditValues(updated)]);
    await client.query("COMMIT");
    return "saved";
  } catch {
    if (client) {
      await client.query("ROLLBACK").catch(() => { releaseError = true; });
    }
    return "unavailable";
  } finally {
    client?.release(releaseError);
  }
}
