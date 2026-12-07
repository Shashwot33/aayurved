import assert from "node:assert/strict";
import { test } from "node:test";
import pg from "pg";
import { listCatalogHistory } from "../src/lib/admin/audit.ts";
import { findTherapy, listTherapyCategories } from "../src/lib/db/catalog.ts";
import { findAdminTherapy, submitTherapyEdit } from "../src/lib/admin/therapies.ts";

function localFixtureUrl() {
  try {
    const url = new URL(process.env.TEST_DATABASE_URL);
    if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
        url.pathname === "/kanchan_catalog_test" && !url.search) return url;
  } catch {
    // Keep credentials out of validation errors.
  }
  throw new Error("Use a disposable loopback kanchan_catalog_test database.");
}

const origin = "https://clinic.example.org";
const access = { status: "authorized", subject: "oidc|fixture", name: "QA fixture", origin };
const id = "ayurvedic-massage";
const publicUrl = process.env.TEST_ADMIN_PUBLIC_HTTP === "true"
  ? "http://127.0.0.1:3128/services/therapies/ayurvedic-massage"
  : null;


function fields(version, changes = {}) {
  const form = new FormData();
  for (const [key, val] of Object.entries({
    name: "Disposable updated therapy", description: "Disposable description.",
    order: "3", price: "1200.01", version: String(version), published: "true", ...changes,
  })) form.set(key, val);
  return form;
}

test("therapy transactions and permissions with mocked staff and real PostgreSQL", async (t) => {
  const ownerUrl = localFixtureUrl();
  const writerUrl = new URL(ownerUrl);
  writerUrl.username = "catalog_writer_test";
  writerUrl.password = process.env.TEST_WRITER_PASSWORD ?? "";
  const readerUrl = new URL(ownerUrl);
  readerUrl.username = "catalog_web_test";
  readerUrl.password = process.env.TEST_READER_PASSWORD ?? "";

  const auditUrl = new URL(ownerUrl);
  auditUrl.username = "catalog_audit_test";
  auditUrl.password = process.env.TEST_AUDIT_PASSWORD ?? "";

  process.env.DATABASE_AUDIT_URL = auditUrl.href;
  process.env.DATABASE_WRITER_URL = writerUrl.href;
  process.env.DATABASE_URL = readerUrl.href;
  process.env.ADMIN_WRITES_ENABLED = "true";
  process.env.CATALOG_SOURCE = "database";

  const owner = new pg.Client({ connectionString: ownerUrl.href });
  const writer = new pg.Client({ connectionString: writerUrl.href });
  const reader = new pg.Client({ connectionString: readerUrl.href });
  const auditor = new pg.Client({ connectionString: auditUrl.href });
  await owner.connect();
  try {
    await writer.connect();
    await reader.connect();
    await auditor.connect();
    const original = await findAdminTherapy(access, id);
    assert.equal(original.edit_version, 0);
    let version = original.edit_version;

    try {
      await t.test("writer cannot touch slugs, packages, audit history or schema, and reader cannot write", async () => {
        await assert.rejects(writer.query("UPDATE catalog.therapies SET slug = 'bad'"), { code: "42501" });
        await assert.rejects(writer.query("SELECT * FROM catalog.packages"), { code: "42501" });
        await assert.rejects(writer.query("DELETE FROM catalog.therapy_audit"), { code: "42501" });
        await assert.rejects(writer.query("CREATE TABLE catalog.bad (id int)"), { code: "42501" });
        await assert.rejects(reader.query("UPDATE catalog.therapies SET name = 'bad'"), { code: "42501" });
        await assert.rejects(reader.query("SELECT * FROM catalog.therapy_audit"), { code: "42501" });
      });

      await t.test("invalid, anonymous, forbidden, linked-price and cross-origin writes do not persist", async () => {
        assert.equal(await submitTherapyEdit({ status: "anonymous" }, origin, id, fields(version)), "denied");
        assert.equal(await submitTherapyEdit({ status: "forbidden" }, origin, id, fields(version)), "denied");
        assert.equal(await submitTherapyEdit(access, "https://other.example.org", id, fields(version)), "denied");
        assert.equal(await submitTherapyEdit(access, origin, id, fields(version, { order: "-1" })), "invalid");
        assert.equal(await submitTherapyEdit(access, origin, "shiro-dhara-seven-day", fields(0)), "linked_price");
        assert.deepEqual(await findAdminTherapy(access, id), original);
      });

      await t.test("optimistic concurrency saves one edit and records one audit row", async () => {
        const results = await Promise.all([
          submitTherapyEdit(access, origin, id, fields(version)),
          submitTherapyEdit(access, origin, id, fields(version)),
        ]);
        assert.deepEqual(results.sort(), ["conflict", "saved"]);
        version++;
        const updated = await findAdminTherapy(access, id);
        const publicRecord = await findTherapy(original.slug);
        assert.equal(updated.slug, original.slug);
        assert.equal(updated.edit_version, version);
        assert.equal(publicRecord.price, "Rs. 1,200.01");
        assert.equal(publicRecord.description, "Disposable description.");
        if (publicUrl) {
          const response = await fetch(publicUrl, { signal: AbortSignal.timeout(15000) });
          assert.equal(response.status, 200);
          const page = await response.text();
          assert.match(page, /Disposable description\./);
          assert.match(page, /Rs\. 1,200\.01/);
        }
        const category = (await listTherapyCategories()).find(({ id }) => id === original.category_id);
        assert.equal(category.services.at(-1).id, id);
        const { rows } = await owner.query("SELECT * FROM catalog.therapy_audit WHERE therapy_id = $1", [id]);
        assert.equal(rows.length, 1);
        assert.equal(rows[0].actor_subject, access.subject);
        assert.equal(rows[0].operation, "update");
        assert.equal(rows[0].previous_values.priceMinor, original.price_minor);
        assert.equal(rows[0].new_values.priceMinor, 120001);
        assert.ok(rows[0].recorded_at instanceof Date);
      });

      await t.test("audit failure rolls the edit back", async () => {
        const grants = "INSERT (therapy_id, actor_subject, operation, previous_values, new_values)";
        await owner.query(`REVOKE ${grants} ON catalog.therapy_audit FROM catalog_writer_test`);
        try {
          const before = await findAdminTherapy(access, id);
          assert.equal(await submitTherapyEdit(access, origin, id, fields(version, { name: "Rollback fixture" })), "unavailable");
          assert.deepEqual(await findAdminTherapy(access, id), before);
          const { rows } = await owner.query("SELECT operation FROM catalog.therapy_audit WHERE therapy_id = $1", [id]);
          assert.deepEqual(rows, [{ operation: "update" }]);
        } finally {
          await owner.query(`GRANT ${grants} ON catalog.therapy_audit TO catalog_writer_test`);
        }
      });

      await t.test("unpublish and publish update public visibility and audit operation", async () => {
        assert.equal(await submitTherapyEdit(access, origin, id, fields(version, { published: "false" })), "saved");
        version++;
        assert.equal(await findTherapy(original.slug), null);
        if (publicUrl) {
          const response = await fetch(publicUrl, { signal: AbortSignal.timeout(15000) });
          assert.equal(response.status, 404);
        }
        assert.equal(await submitTherapyEdit(access, origin, id, fields(version)), "saved");
        assert.equal((await findTherapy(original.slug)).slug, original.slug);
        const { rows } = await owner.query("SELECT operation FROM catalog.therapy_audit WHERE therapy_id = $1 ORDER BY id", [id]);
        assert.deepEqual(rows.map(({ operation }) => operation), ["update", "unpublish", "publish"]);
      });
    } finally {
      await owner.query(`
        UPDATE catalog.therapies SET name=$2, description=$3, price_minor=$4, display_order=$5, published=$6, edit_version=$7
        WHERE id=$1
      `, [id, original.name, original.description, original.price_minor,
        original.display_order, original.published, original.edit_version]);
      await owner.query("DELETE FROM catalog.therapy_audit WHERE therapy_id = $1 AND actor_subject = $2", [id, access.subject]);
    }
    await t.test("audit reader can only read the projection and pages do not overlap", async () => {
      await assert.rejects(auditor.query("SELECT * FROM catalog.therapy_audit"), { code: "42501" });
      await assert.rejects(auditor.query("UPDATE catalog.staff_catalog_history SET operation = 'update'"), { code: "42501" });
      await assert.rejects(auditor.query("SELECT * FROM catalog.therapies"), { code: "42501" });
      await assert.rejects(reader.query("SELECT * FROM catalog.staff_catalog_history"), { code: "42501" });
      await assert.rejects(writer.query("SELECT * FROM catalog.staff_catalog_history"), { code: "42501" });

      const subject = "oidc|audit-fixture";
      try {
        assert.deepEqual((await listCatalogHistory(access)).events, []);
        await owner.query(`
          INSERT INTO catalog.therapy_audit (therapy_id, actor_subject, operation, previous_values, new_values)
          SELECT $1, $2, 'update', '{"name":"<script>fixture</script>","internal":"hidden"}'::jsonb,
            jsonb_build_object('name', concat('Fixture ', i), 'internal', 'hidden')
          FROM generate_series(1, 51) i
        `, [id, subject]);
        const first = await listCatalogHistory(access);
        const second = await listCatalogHistory(access, first.next);
        const third = await listCatalogHistory(access, second.next);
        const combined = [...first.events, ...second.events, ...third.events];
        assert.deepEqual([first.events.length, second.events.length, third.events.length], [25, 25, 1]);
        assert.equal(third.next, null);
        assert.equal(new Set(combined.map(({ id }) => id)).size, 51);
        assert.ok(combined.every((event, i) => i === 0 || BigInt(combined[i - 1].id) > BigInt(event.id)));
        assert.equal(combined[0].previous_values.name, "<script>fixture</script>");
        assert.equal("internal" in combined[0].previous_values, false);
        assert.equal("internal" in combined[0].new_values, false);
        await assert.rejects(listCatalogHistory({ status: "forbidden" }), /Staff authorization/);
      } finally {
        await owner.query("DELETE FROM catalog.therapy_audit WHERE actor_subject=$1", [subject]);
      }
    });
  } finally {
    await Promise.all([owner.end(), reader.end(), writer.end(), auditor.end()]);
  }
});
