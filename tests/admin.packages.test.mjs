import assert from "node:assert/strict";
import { test } from "node:test";
import { findAdminPackage, listAdminPackages, parsePackageEdit, submitPackageEdit } from "../src/lib/admin/packages.ts";

const origin = "https://clinic.example.org";
const staff = { status: "authorized", subject: "oidc|fixture", name: "QA", origin };

function packageForm(overrides = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    name: "QA package", duration: "7 days", homeDescription: "QA homepage description.",
    catalogDescription: "QA catalog description.", summary: "QA detail description.",
    price: "8500.05", order: "2", version: "0", published: "true", ...overrides,
  })) form.set(key, value);
  return form;
}

test("package fields validate exact NPR, publication, required descriptions and order", () => {
  assert.equal(parsePackageEdit(packageForm()).price, 850005);
  for (const patch of [
    { price: "-1" }, { price: "1.000" }, { price: "21474836.48" }, { price: "" },
    { duration: "" }, { name: "" }, { homeDescription: "" }, { catalogDescription: "x".repeat(5001) },
    { summary: "\0" }, { order: "1.2" }, { order: "-1" }, { version: "-1" }, { published: "on" },
  ]) assert.equal(parsePackageEdit(packageForm(patch)), null, Object.keys(patch)[0]);
  assert.equal(parsePackageEdit({ price: "8500" }), null);
  const duplicate = packageForm();
  duplicate.append("price", "0");
  assert.equal(parsePackageEdit(duplicate), null);
});

test("package repositories deny unauthorized users, missing origins and disabled writes", async () => {
  for (const status of ["anonymous", "forbidden", "unavailable"]) {
    const denied = { status };
    await assert.rejects(listAdminPackages(denied), /Staff authorization/);
    await assert.rejects(findAdminPackage(denied, "fixture"), /Staff authorization/);
    assert.deepEqual(await submitPackageEdit(denied, origin, "fixture", packageForm()), { status: "denied" });
  }
  assert.deepEqual(await submitPackageEdit(staff, null, "fixture", packageForm()), { status: "denied" });
  assert.deepEqual(await submitPackageEdit(staff, "https://foreign.example.org", "fixture", packageForm()), { status: "denied" });
  const previous = process.env.ADMIN_WRITES_ENABLED;
  try {
    process.env.ADMIN_WRITES_ENABLED = "false";
    assert.deepEqual(await submitPackageEdit(staff, origin, "fixture", packageForm()), { status: "disabled" });
  } finally {
    if (previous === undefined) delete process.env.ADMIN_WRITES_ENABLED;
    else process.env.ADMIN_WRITES_ENABLED = previous;
  }
});
