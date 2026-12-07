import assert from "node:assert/strict";
import { test } from "node:test";
import pg from "pg";
import { listCatalogHistory } from "../src/lib/admin/audit.ts";
import { findAdminPackage, listAdminPackages, submitPackageEdit } from "../src/lib/admin/packages.ts";
import { listTherapyCategories, findPackage } from "../src/lib/db/catalog.ts";

const id = "shiro-dhara-seven-day";
const origin = "https://clinic.example.org";
const staff = { status: "authorized", subject: "oidc|package-fixture", name: "QA", origin };

function localFixtureUrl() {
  try {
    const url = new URL(process.env.TEST_DATABASE_URL);
    if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        url.pathname === "/kanchan_catalog_test" && !url.search) return url;
  } catch {
    // Keep configuration out of errors.
  }
  throw new Error("Use a disposable loopback kanchan_catalog_test database.");
}

function form(version, overrides = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    name: "Disposable package", duration: "8 days", homeDescription: "Disposable homepage copy.",
    catalogDescription: "Disposable catalog copy.", summary: "Disposable detail copy.",
    price: "8500.05", order: "9", version: String(version), published: "true", ...overrides,
  })) data.set(key, value);
  return data;
}

async function verifyHttp(path, status, contains = [], excludes = []) {
  if (process.env.TEST_ADMIN_PUBLIC_HTTP !== "true") return;
  const response = await fetch("http://127.0.0.1:3128" + path, { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, status, path);
  const page = await response.text();
  for (const substring of contains) assert.ok(page.includes(substring), path + " missing " + substring);
  for (const substring of excludes) assert.ok(!page.includes(substring), path + " retained " + substring);
}

test("package administration with mocked staff and disposable PostgreSQL", async (t) => {
  const ownerUrl = localFixtureUrl();
  function fixtureLogin(username) {
    const url = new URL(ownerUrl);
    url.username = username;
    url.password = ({
      catalog_web_test: process.env.TEST_READER_PASSWORD,
      catalog_writer_test: process.env.TEST_WRITER_PASSWORD,
      catalog_audit_test: process.env.TEST_AUDIT_PASSWORD,
      catalog_package_writer_test: process.env.TEST_PACKAGE_WRITER_PASSWORD,
    })[username] ?? "";
    return url.href;
  }
  process.env.DATABASE_PACKAGE_WRITER_URL = fixtureLogin("catalog_package_writer_test");
  process.env.DATABASE_AUDIT_URL = fixtureLogin("catalog_audit_test");
  process.env.DATABASE_URL = fixtureLogin("catalog_web_test");
  process.env.ADMIN_WRITES_ENABLED = "true";
  process.env.CATALOG_SOURCE = "database";
  const owner = new pg.Client({ connectionString: ownerUrl.href });
  const writer = new pg.Client({ connectionString: process.env.DATABASE_PACKAGE_WRITER_URL });
  const reader = new pg.Client({ connectionString: process.env.DATABASE_URL });
  const therapyWriter = new pg.Client({ connectionString: fixtureLogin("catalog_writer_test") });
  await owner.connect();
  try {
    await Promise.all([writer.connect(), reader.connect(), therapyWriter.connect()]);
    const original = await findAdminPackage(staff, id);
    assert.equal(original.edit_version, 0);
    const unrelated = await findPackage("matra-basti-one-week");
    let version = original.edit_version;
    const edit = (changes) => submitPackageEdit(staff, origin, id, form(version, changes));
    const auditRows = async () => (await owner.query(
      "SELECT * FROM catalog.therapy_audit WHERE actor_subject = $1 ORDER BY id", [staff.subject],
    )).rows;

    try {
      await t.test("the package writer cannot change URLs, delete, touch therapies or read audit history", async () => {
        for (const sql of [
          "UPDATE catalog.packages SET slug='blocked'",
          "DELETE FROM catalog.packages",
          "UPDATE catalog.therapies SET published=false",
          "SELECT * FROM catalog.staff_catalog_history",
          "CREATE TABLE catalog.blocked(id int)",
          "INSERT INTO catalog.therapy_audit (therapy_id, actor_subject, operation, previous_values, new_values) VALUES ('ayurvedic-massage','fixture','update','{}','{}')",
        ]) await assert.rejects(writer.query(sql), { code: "42501" });
        await assert.rejects(reader.query("UPDATE catalog.packages SET price_minor=0"), { code: "42501" });
        await assert.rejects(therapyWriter.query("UPDATE catalog.packages SET price_minor=0"), { code: "42501" });
        assert.equal((await listAdminPackages(staff)).length, 3);
        assert.equal(await findAdminPackage(staff, "unknown"), null);
      });

      await t.test("one concurrent edit wins and the committed price reaches all public views", async () => {
        assert.deepEqual(await edit({ order: "-1" }), { status: "invalid" });
        const results = await Promise.all([edit(), edit()]);
        assert.deepEqual(results.map(({ status }) => status).sort(), ["conflict", "saved"]);
        version++;
        assert.equal((await findAdminPackage(staff, id)).slug, original.slug);
        assert.equal((await listAdminPackages(staff)).at(-1).id, id);
        const [event] = await auditRows();
        assert.equal(event.operation, "update");
        assert.equal(event.package_id, id);
        assert.equal(event.therapy_id, null);
        assert.equal(event.previous_values.priceMinor, original.price_minor);
        assert.equal(event.new_values.priceMinor, 850005);
        assert.equal(event.new_values.duration, "8 days");
        assert.ok(event.recorded_at instanceof Date);
        const linked = (await listTherapyCategories()).flatMap(({ services }) => services).find((row) => row.id === id);
        assert.equal(linked.price, "Rs. 8,500.05");
        assert.equal((await findPackage(id)).price, linked.price);
        assert.deepEqual(await findPackage("matra-basti-one-week"), unrelated);
        await verifyHttp("/", 200, ["Rs. 8,500.05", "Disposable homepage copy."]);
        await verifyHttp("/services/packages", 200, ["Rs. 8,500.05", "Disposable catalog copy."]);
        await verifyHttp("/services/therapies", 200, ["Rs. 8,500.05"]);
        await verifyHttp("/services/packages/" + id, 200, ["Rs. 8,500.05", "Disposable detail copy.", "8 days"]);
      });

      await t.test("failed audit append rolls back the package edit", async () => {
        const columns = "INSERT (package_id, actor_subject, operation, previous_values, new_values)";
        await owner.query(`REVOKE ${columns} ON catalog.therapy_audit FROM catalog_package_writer_test`);
        try {
          const before = await findAdminPackage(staff, id);
          assert.deepEqual(await edit({ price: "99.99" }), { status: "unavailable" });
          assert.deepEqual(await findAdminPackage(staff, id), before);
          assert.equal((await auditRows()).length, 1);
        } finally {
          await owner.query(`GRANT ${columns} ON catalog.therapy_audit TO catalog_package_writer_test`);
        }
      });

      await t.test("publication controls linked rows, detail status and sitemap, and history mixes event types", async () => {
        assert.deepEqual(await edit({ published: "false" }), { status: "saved", version: ++version });
        assert.equal(await findPackage(id), null);
        assert.ok(!(await listTherapyCategories()).flatMap(({ services }) => services).some((row) => row.id === id));
        await verifyHttp("/services/packages/" + id, 404);
        await verifyHttp("/services/therapies", 200, [], ["Rs. 8,500.05"]);
        await verifyHttp("/sitemap.xml", 200, [], ["/services/packages/" + id]);
        assert.deepEqual(await edit(), { status: "saved", version: ++version });
        await verifyHttp("/services/packages/" + id, 200, ["Rs. 8,500.05"]);
        await verifyHttp("/sitemap.xml", 200, ["/services/packages/" + id]);
        const events = await auditRows();
        assert.deepEqual(events.map(({ operation }) => operation), ["update", "unpublish", "publish"]);
        await owner.query(
          "INSERT INTO catalog.therapy_audit (therapy_id, actor_subject, operation, previous_values, new_values) VALUES ($1,$2,'update','{}','{}')",
          ["ayurvedic-massage", staff.subject],
        );
        const history = (await listCatalogHistory(staff)).events.filter((event) => event.actor_subject === staff.subject);
        assert.equal(history.length, 4);
        assert.equal(history[0].therapy_id, "ayurvedic-massage");
        assert.equal(history[1].package_id, id);
        assert.equal(history[1].new_values.summary, "Disposable detail copy.");
        assert.ok(history.every((event, i) => i === 0 || BigInt(history[i - 1].id) > BigInt(event.id)));
      });
    } finally {
      await owner.query(`
        UPDATE catalog.packages
        SET name=$2, duration_label=$3, price_minor=$4, home_description=$5,
            catalog_description=$6, summary=$7, display_order=$8, published=$9, edit_version=$10
        WHERE id=$1
      `, [id, original.name, original.duration_label, original.price_minor, original.home_description,
        original.catalog_description, original.summary, original.display_order, original.published, original.edit_version]);
      await owner.query("DELETE FROM catalog.therapy_audit WHERE actor_subject=$1", [staff.subject]);
    }
  } finally {
    await Promise.all([owner.end(), writer.end(), reader.end(), therapyWriter.end()]);
  }
});
