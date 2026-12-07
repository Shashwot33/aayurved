import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import type { Client } from "pg";
import { packages } from "../src/data/packages.ts";
import { featuredTherapies, therapies, therapyCategories } from "../src/data/therapies.ts";
import type { TherapyDetail } from "../src/types/services.ts";
import { parseCatalogPrice } from "../src/lib/db/price.ts";
import { encryptPhone, lookupPhone } from "../src/lib/admin/phone-encryption.ts";

const migrationsDirectory = new URL("../db/migrations/", import.meta.url);

async function inCatalogTransaction(
  client: Client,
  operation: () => Promise<void>,
): Promise<void> {
  await client.query("BEGIN");
  try {
    // Serialize migrations and seeding even when two setup processes start together.
    await client.query("SELECT pg_advisory_xact_lock(28491, 101)");
    await operation();
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  }
}

export async function migrateCatalog(client: Client): Promise<void> {
  const filenames = (await readdir(migrationsDirectory))
    .filter((name) => /^\d{3}_[a-z0-9_]+\.sql$/.test(name))
    .sort();

  if (!filenames.length) throw new Error("No catalog migrations found.");

  await inCatalogTransaction(client, async () => {
    await client.query("CREATE SCHEMA IF NOT EXISTS catalog");
    await client.query(`
      CREATE TABLE IF NOT EXISTS catalog.schema_migrations (
        filename text PRIMARY KEY,
        checksum text NOT NULL,
        applied_at timestamptz NOT NULL DEFAULT current_timestamp
      )
    `);
    const { rows } = await client.query<{ filename: string; checksum: string }>(
      "SELECT filename, checksum FROM catalog.schema_migrations ORDER BY filename",
    );

    // An existing database must contain an unchanged prefix of the local migration history.
    for (const [index, applied] of rows.entries()) {
      if (filenames[index] !== applied.filename) throw new Error("Unexpected catalog migration history.");
      const sql = await readMigration(applied.filename);
      if (hash(sql) !== applied.checksum) throw new Error("An applied catalog migration has changed.");
    }

    for (const filename of filenames.slice(rows.length)) {
      const sql = await readMigration(filename);
      await client.query(sql);
      if (filename === "010_encrypt_owner_phones.sql") {
        const { rows: phones } = await client.query<{ id: string; phone: string }>(
          "SELECT id, phone FROM catalog.owner_accounts WHERE phone_ciphertext IS NULL FOR UPDATE",
        );
        for (const { id, phone } of phones) {
          await client.query("UPDATE catalog.owner_accounts SET phone_ciphertext=$2, phone_lookup=$3 WHERE id=$1",
            [id, encryptPhone(phone, id), lookupPhone(phone)]);
        }
      }
      await client.query("INSERT INTO catalog.schema_migrations (filename, checksum) VALUES ($1, $2)", [
        filename, hash(sql),
      ]);
    }
  });
}

async function readMigration(filename: string): Promise<string> {
  return (await readFile(new URL(filename, migrationsDirectory), "utf8")).replace(/\r\n/g, "\n");
}

function hash(sql: string): string {
  return createHash("sha256").update(sql).digest("hex");
}

export async function seedCatalog(client: Client): Promise<void> {
  const packageIds = new Set(packages.map(({ slug }) => slug));
  const featuredOrder = new Map(featuredTherapies.map(({ slug }, order) => [slug, order] as const));
  const details = new Map<string, { therapy: TherapyDetail; order: number | null }>(
    therapies.map((therapy) => [therapy.slug, { therapy, order: featuredOrder.get(therapy.slug) ?? null }] as const),
  );

  await inCatalogTransaction(client, async () => {
    for (const [order, entry] of packages.entries()) {
      await client.query(`
        INSERT INTO catalog.packages (
          id, slug, name, kind, variant, duration_label, price_minor,
          home_description, catalog_description, summary, display_order, published
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true)
        ON CONFLICT (id) DO NOTHING
      `, [
        entry.slug, entry.slug, entry.name, entry.type, entry.variant ?? null, entry.duration,
        parseCatalogPrice(entry.price), entry.homeDescription, entry.catalogDescription, entry.summary, order,
      ]);
    }

    for (const [categoryOrder, category] of therapyCategories.entries()) {
      await client.query(`
        INSERT INTO catalog.therapy_categories (id, title, display_order, published)
        VALUES ($1, $2, $3, true)
        ON CONFLICT (id) DO NOTHING
      `, [category.id, category.title, categoryOrder]);

      for (const [order, entry] of category.services.entries()) {
        const detail = entry.slug ? details.get(entry.slug) : undefined;
        if (entry.slug && !detail) throw new Error("A therapy detail route has no seed record.");
        const packageId = packageIds.has(entry.id) ? entry.id : null;
        const name = detail?.therapy.name ?? entry.name;
        const catalogName = detail?.therapy.catalogName ?? (name === entry.name ? null : entry.name);

        await client.query(`
          INSERT INTO catalog.therapies (
            id, category_id, slug, name, catalog_name, price_minor, package_id,
            display_order, featured_order, published
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)
          ON CONFLICT (id) DO NOTHING
        `, [
          entry.id, category.id, entry.slug ?? null, name, catalogName,
          packageId ? null : parseCatalogPrice(entry.price), packageId, order, detail?.order ?? null,
        ]);
      }
    }
  });
}
