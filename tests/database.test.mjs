import assert from "node:assert/strict";
import { test } from "node:test";
import { listPackages } from "../src/lib/db/catalog.ts";
import { formatCatalogPrice, parseCatalogPrice } from "../src/lib/db/price.ts";

test("catalog prices round-trip as exact NPR minor units", () => {
  assert.equal(parseCatalogPrice("Rs. 1,200"), 120000);
  assert.equal(parseCatalogPrice("Rs. 1,200.05"), 120005);
  assert.equal(formatCatalogPrice(120005), "Rs. 1,200.05");
  for (const malformed of ["Rs. -500", "Rs. 1,20", "NaN", "Rs. 99,999,999", "Rs. 2.001"]) {
    assert.throws(() => parseCatalogPrice(malformed), /Invalid NPR price/);
  }
});

test("catalog reads fail explicitly when configuration or connectivity is missing", async () => {
  const previous = process.env.DATABASE_URL;
  try {
    delete process.env.DATABASE_URL;
    await assert.rejects(listPackages, { name: "CatalogDatabaseError", code: "not_configured" });

    process.env.DATABASE_URL = "https://invalid.example/db";
    await assert.rejects(listPackages, { name: "CatalogDatabaseError", code: "invalid_config" });

    process.env.DATABASE_URL = "postgresql://unused@127.0.0.1:1/catalog_test";
    await assert.rejects(listPackages, {
      name: "CatalogDatabaseError", code: "unavailable", message: "Published catalog data is unavailable.",
    });
  } finally {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  }
});
