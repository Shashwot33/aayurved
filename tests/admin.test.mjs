import assert from "node:assert/strict";
import { test } from "node:test";
import { authSettings, resolveStaff, adminWritesEnabled } from "../src/lib/admin/security.ts";
import { auditCursor, listCatalogHistory } from "../src/lib/admin/audit.ts";
import { findAdminTherapy, listAdminTherapies, parseTherapyEdit, submitTherapyEdit } from "../src/lib/admin/therapies.ts";

const fixture = {
  AUTH0_DOMAIN: "identity.example.org",
  AUTH0_CLIENT_ID: "fixture-client",
  AUTH0_CLIENT_SECRET: "fixture-placeholder",
  AUTH0_SECRET: "a".repeat(64),
  APP_BASE_URL: "https://clinic.example.org",
  ADMIN_AUTH0_SUBJECTS: "oidc|fixture",
};

function form(values = {}) {
  const data = new FormData();
  for (const [key, v] of Object.entries({
    name: "QA fixture", description: "", price: "1200.05", order: "1",
    version: "0", published: "true", ...values,
  })) data.set(key, v);
  return data;
}

test("staff configuration and managed session authorization fail closed", async () => {
  assert.equal(authSettings({}), null);
  assert.equal(authSettings({ ...fixture, AUTH0_SECRET: "short" }), null);
  assert.equal(authSettings({ ...fixture, APP_BASE_URL: "http://clinic.example.org" }), null);
  assert.equal(authSettings({ ...fixture, AUTH0_DOMAIN: "identity.example.org/path" }), null);
  assert.equal(authSettings({ ...fixture, ADMIN_AUTH0_SUBJECTS: "" }), null);
  assert.equal(authSettings({ ...fixture, ADMIN_AUTH0_SUBJECTS: "oidc|first,oidc|second" }), null);
  const settings = authSettings(fixture);
  assert.equal((await resolveStaff(null, async () => { throw Error("must not read session"); })).status, "unavailable");
  assert.equal((await resolveStaff(settings, async () => { throw Error("broken session"); })).status, "unavailable");
  assert.equal((await resolveStaff(settings, async () => undefined)).status, "anonymous");
  assert.equal((await resolveStaff(settings, async () => ({ sub: "oidc|other", name: "QA" }))).status, "forbidden");
  assert.equal((await resolveStaff(settings, async () => ({ sub: "oidc|fixture" }))).status, "authorized");
});

test("mutation rejects missing staff, a foreign origin and disabled deployments", async () => {
  const authorized = { status: "authorized", subject: "oidc|fixture", origin: fixture.APP_BASE_URL };
  assert.equal(await submitTherapyEdit({ status: "anonymous" }, fixture.APP_BASE_URL, "a", form()), "denied");
  assert.equal(await submitTherapyEdit({ status: "forbidden" }, fixture.APP_BASE_URL, "a", form()), "denied");
  assert.equal(await submitTherapyEdit(authorized, "https://other.example.org", "a", form()), "denied");
  assert.equal(await submitTherapyEdit(authorized, null, "a", form()), "denied");
  assert.equal(adminWritesEnabled({ ADMIN_WRITES_ENABLED: "true", CATALOG_SOURCE: "static" }), false);
  assert.equal(adminWritesEnabled({ ADMIN_WRITES_ENABLED: "false", CATALOG_SOURCE: "database" }), false);
  assert.equal(adminWritesEnabled({ ADMIN_WRITES_ENABLED: "true", CATALOG_SOURCE: "database" }), true);
});

test("therapy editor validates content, optimistic version, publication and exact price", () => {
  assert.equal(parseTherapyEdit(form()).price, 120005);
  assert.equal(parseTherapyEdit(form()).description, null);
  for (const patch of [
    { name: "" }, { name: "a".repeat(121) }, { description: "x".repeat(5001) },
    { price: "-1" }, { price: "1.001" }, { price: "99999999" }, { order: "-1" },
    { order: "1.5" }, { version: "-1" }, { published: "maybe" },
  ]) assert.equal(parseTherapyEdit(form(patch)), null, Object.keys(patch)[0]);
  assert.equal(parseTherapyEdit({ name: "crafted action payload" }), null);
  const duplicate = form();
  duplicate.append("price", "1");
  assert.equal(parseTherapyEdit(duplicate), null);
});

test("protected repositories check access before connecting and validate audit cursors", async () => {
  for (const status of ["anonymous", "forbidden", "unavailable"]) {
    const denied = { status };
    await assert.rejects(listAdminTherapies(denied), /Staff authorization/);
    await assert.rejects(findAdminTherapy(denied, "ayurvedic-massage"), /Staff authorization/);
    await assert.rejects(listCatalogHistory(denied), /Staff authorization/);
  }
  const authorized = { status: "authorized", subject: "oidc|fixture", name: "QA", origin: fixture.APP_BASE_URL };
  for (const invalid of ["0", "-1", "1.5", "1e2", "9223372036854775808", ["1", "2"], "1 OR 1=1"]) {
    assert.equal(auditCursor(invalid), null);
    await assert.rejects(listCatalogHistory(authorized, invalid), /Invalid audit cursor/);
  }
  assert.equal(auditCursor("9223372036854775807"), "9223372036854775807");
});
