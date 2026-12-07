import assert from "node:assert/strict";
import { test } from "node:test";
import pg from "pg";
import { migrateCatalog, seedCatalog } from "../scripts/catalog-setup.ts";
import { packages } from "../src/data/packages.ts";
import { featuredTherapies, therapyCategories } from "../src/data/therapies.ts";
import {
  findPackage, findTherapy, listFeaturedTherapies, listPackages, listTherapyCategories,
} from "../src/lib/db/catalog.ts";
import { databaseOptions } from "../src/lib/db/config.ts";

test("PostgreSQL migration, seeding, public reads and constraints", async (t) => {
  const options = databaseOptions("TEST_DATABASE_URL");
  const url = new URL(options.connectionString);
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
    url.pathname === "/kanchan_catalog_test" && !url.search,
  "Use a disposable local database named kanchan_catalog_test.");

  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = options.connectionString;
  const client = new pg.Client(options);
  try {
    await client.connect();

    await t.test("migrations and seeds can run twice without duplicates", async () => {
      await migrateCatalog(client);
      await migrateCatalog(client);
      await seedCatalog(client);
      await seedCatalog(client);
      const { rows: [counts] } = await client.query(`
        SELECT (SELECT count(*)::int FROM catalog.schema_migrations) AS migrations,
               (SELECT count(*)::int FROM catalog.therapy_categories) AS categories,
               (SELECT count(*)::int FROM catalog.therapies) AS therapies,
               (SELECT count(*)::int FROM catalog.packages) AS packages
      `);
      assert.deepEqual(counts, { migrations: 4, categories: 5, therapies: 17, packages: 3 });
    });

    await t.test("public queries match the static catalog, including order, exact prices and stable IDs", async () => {
      assert.deepEqual(await listTherapyCategories(), therapyCategories);
      assert.deepEqual(await listFeaturedTherapies(), featuredTherapies);
      assert.deepEqual(await listPackages(), packages);
      for (const therapy of featuredTherapies) assert.deepEqual(await findTherapy(therapy.slug), therapy);
      for (const entry of packages) assert.deepEqual(await findPackage(entry.slug), entry);
      assert.equal(await findTherapy("unknown"), null);
      assert.equal(await findPackage("unknown"), null);
      const { rows } = await client.query(
        "SELECT id, slug FROM catalog.packages ORDER BY display_order",
      );
      assert.deepEqual(rows, packages.map(({ slug }) => ({ id: slug, slug })));
    });

    await t.test("schema rejects invalid prices, duplicate slugs, invalid relations and feature positions", async () => {
      await assert.rejects(client.query("UPDATE catalog.packages SET price_minor = -1"), { code: "23514" });
      await assert.rejects(client.query(
        "UPDATE catalog.packages SET slug = 'shiro-dhara-seven-day' WHERE id = 'matra-basti-one-week'",
      ), { code: "23505" });
      await assert.rejects(client.query(
        "UPDATE catalog.therapies SET slug = 'ayurvedic-massage' WHERE id = 'leechTherapy'",
      ), { code: "23505" });
      await assert.rejects(client.query(
        "UPDATE catalog.therapies SET category_id = 'unknown' WHERE id = 'leechTherapy'",
      ), { code: "23503" });
      await assert.rejects(client.query(
        "UPDATE catalog.therapies SET price_minor = 1 WHERE id = 'shiro-dhara-seven-day'",
      ), { code: "23514" });
      await assert.rejects(client.query(
        "UPDATE catalog.therapies SET featured_order = 0 WHERE id = 'leechTherapy'",
      ), { code: "23514" });
    });

    await t.test("unpublished items are hidden and a linked therapy uses the package price", async () => {
      try {
        await client.query("UPDATE catalog.therapies SET published = false WHERE id = 'ayurvedic-massage'");
        await client.query("UPDATE catalog.therapy_categories SET published = false WHERE id = 'specialty'");
        await client.query("UPDATE catalog.packages SET published = false WHERE id = 'matra-basti-one-week'");
        await client.query("UPDATE catalog.packages SET price_minor = 850001 WHERE id = 'shiro-dhara-seven-day'");
        await seedCatalog(client);

        assert.equal(await findTherapy("ayurvedic-massage"), null);
        assert.equal(await findTherapy("acupuncture"), null);
        assert.equal(await findPackage("matra-basti-one-week"), null);
        assert.equal((await listFeaturedTherapies()).length, 2);
        const categories = await listTherapyCategories();
        assert.ok(!categories.some(({ id }) => id === "specialty"));
        const plans = categories.find(({ id }) => id === "multi-day").services;
        assert.deepEqual(plans.map(({ id, price }) => [id, price]), [
          ["shiro-dhara-seven-day", "Rs. 8,500.01"],
        ]);
        assert.equal((await findPackage("shiro-dhara-seven-day")).price, plans[0].price);
      } finally {
        await client.query("UPDATE catalog.therapies SET published = true WHERE id = 'ayurvedic-massage'");
        await client.query("UPDATE catalog.therapy_categories SET published = true WHERE id = 'specialty'");
        await client.query("UPDATE catalog.packages SET published = true WHERE id = 'matra-basti-one-week'");
        await client.query("UPDATE catalog.packages SET price_minor = 850000 WHERE id = 'shiro-dhara-seven-day'");
      }
    });
  } finally {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
    await client.end();
  }
});
