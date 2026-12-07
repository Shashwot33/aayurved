import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import pg from "pg";

const ownerUrl = new URL(process.env.TEST_DATABASE_URL);
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(ownerUrl.hostname));
assert.equal(ownerUrl.pathname, "/kanchan_catalog_test");
assert.equal(ownerUrl.search, "");

const readerUrl = new URL(ownerUrl);
readerUrl.username = "catalog_web_test";
readerUrl.password = "";

async function withSite(port, databaseUrl, check) {
  const env = { ...process.env, CATALOG_SOURCE: "database" };
  delete env.DATABASE_ADMIN_URL;
  delete env.TEST_DATABASE_URL;
  if (databaseUrl) env.DATABASE_URL = databaseUrl;
  else delete env.DATABASE_URL;

  const server = spawn(process.execPath, [
    "node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port),
  ], { env, stdio: "ignore", windowsHide: true });
  const finished = once(server, "exit");
  const base = "http://127.0.0.1:" + port;
  try {
    for (let attempt = 0; attempt < 60; attempt++) {
      if (server.exitCode !== null) throw new Error("Test server exited early.");
      const response = await fetch(base + "/about", { signal: AbortSignal.timeout(1000) }).catch(() => null);
      if (response?.ok) {
        await check(base);
        return;
      }
      await delay(250);
    }
    throw new Error("Test server did not start.");
  } finally {
    server.kill();
    await finished;
  }
}

const get = (base, path) => fetch(base + path, {
  headers: { "User-Agent": "Mozilla/5.0" },
  signal: AbortSignal.timeout(15000),
});
async function html(base, path) {
  const response = await get(base, path);
  assert.equal(response.status, 200, path);
  return response.text();
}

test("database mode serves live published catalog data with a read-only role", async () => {
  const owner = new pg.Client({ connectionString: ownerUrl.href });
  const reader = new pg.Client({ connectionString: readerUrl.href });
  await owner.connect();
  try {
    await reader.connect();
    await assert.rejects(reader.query("UPDATE catalog.packages SET price_minor = 0"), { code: "42501" });
    await assert.rejects(reader.query("SELECT * FROM catalog.therapies"), { code: "42501" });
    await assert.rejects(reader.query("CREATE TABLE catalog.test_write (x int)"), { code: "42501" });

    await withSite(3130, readerUrl.href, async (base) => {
      for (const [path, price] of [
        ["/", "Rs. 8,500"], ["/services/therapies", "Rs. 8,500"],
        ["/services/packages", "Rs. 8,500"], ["/services/packages/shiro-dhara-seven-day", "Rs. 8,500"],
      ]) assert.ok((await html(base, path)).includes(price), path);
      assert.equal((await get(base, "/services/therapies/unknown")).status, 404);
      assert.equal((await get(base, "/services/packages/unknown")).status, 404);
      const sitemap = await html(base, "/sitemap.xml");
      assert.equal((sitemap.match(/<loc>/g) ?? []).length, 14);

      await owner.query("INSERT INTO catalog.therapies (id, category_id, slug, name, price_minor, display_order, published) VALUES ('qa-unfeatured', 'specialty', 'qa-unfeatured', 'QA fixture', 100, 99, true)");
      try {
        await owner.query("INSERT INTO catalog.therapies (id, category_id, slug, name, price_minor, display_order, featured_order, published) VALUES ('qa-featured', 'specialty', 'constructor', 'QA featured fixture', 100, 100, 99, true)");
        assert.match(await html(base, "/"), /QA featured fixture/);
        assert.equal((await get(base, "/services/therapies/qa-unfeatured")).status, 200);
        assert.match(await html(base, "/sitemap.xml"), /\/services\/therapies\/qa-unfeatured/);
        assert.doesNotMatch(await html(base, "/"), /\/services\/therapies\/qa-unfeatured/);
        await owner.query("UPDATE catalog.packages SET price_minor = 850001 WHERE id = 'shiro-dhara-seven-day'");
        for (const path of ["/", "/services/therapies", "/services/packages", "/services/packages/shiro-dhara-seven-day"]) {
          assert.ok((await html(base, path)).includes("Rs. 8,500.01"), path);
        }
        await owner.query("UPDATE catalog.packages SET published = false WHERE id = 'shiro-dhara-seven-day'");
        await owner.query("UPDATE catalog.therapy_categories SET published = false WHERE id = 'specialty'");
        await owner.query("UPDATE catalog.therapies SET published = false WHERE id = 'ayurvedic-massage'");
        for (const path of ["/services/packages/shiro-dhara-seven-day", "/services/therapies/qa-unfeatured", "/services/therapies/acupuncture", "/services/therapies/ayurvedic-massage"]) {
          assert.equal((await get(base, path)).status, 404, path);
        }
        for (const path of ["/", "/services/therapies", "/services/packages", "/sitemap.xml"]) {
          assert.doesNotMatch(await html(base, path), /shiro-dhara-seven-day|Shiro-Dhara \(7 days package\)|\/services\/therapies\/ayurvedic-massage["<]/);
        }
      } finally {
        await owner.query("DELETE FROM catalog.therapies WHERE id IN ('qa-unfeatured', 'qa-featured')");
        await owner.query("UPDATE catalog.packages SET published = true, price_minor = 850000 WHERE id = 'shiro-dhara-seven-day'");
        await owner.query("UPDATE catalog.therapy_categories SET published = true WHERE id = 'specialty'");
        await owner.query("UPDATE catalog.therapies SET published = true WHERE id = 'ayurvedic-massage'");
      }
    });
  } finally {
    await reader.end();
    await owner.end();
  }
});

test("database mode fails with HTTP 500 for missing, invalid and unreachable configuration", async () => {
  for (const [port, url] of [
    [3131, undefined], [3132, "https://invalid.example/db"],
    [3133, "postgresql://unused@127.0.0.1:1/kanchan_catalog_test"],
  ]) {
    await withSite(port, url, async (base) => {
      for (const path of ["/", "/services/therapies", "/services/therapies/ayurvedic-massage", "/sitemap.xml"]) {
        const response = await get(base, path);
        assert.equal(response.status, 500, path);
        assert.doesNotMatch(await response.text(), /Rs\. 1,200/);
      }
    });
  }
});
