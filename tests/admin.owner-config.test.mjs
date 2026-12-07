import assert from "node:assert/strict";
import { test } from "node:test";
import { ownerConfig } from "../src/lib/admin/owner-config.ts";

const valid = {
  ADMIN_OWNER_EMAIL: "OWNER@example.com",
  ADMIN_OWNER_PASSWORD_HASH:
    `scrypt:v1:${"a".repeat(32)}:${"b".repeat(128)}`,
  ADMIN_OWNER_SESSION_SECRET: "c".repeat(64),
  APP_BASE_URL: "https://clinic.example.org",
};

test("exactly one owner is configured", () => {
  const config = ownerConfig(valid);
  assert.equal(config.email, "owner@example.com");
  assert.equal(config.origin, "https://clinic.example.org");
});

test("missing or unsafe configuration is rejected", () => {
  assert.equal(ownerConfig({}), null);
  assert.equal(ownerConfig({ ...valid, ADMIN_OWNER_EMAIL: "" }), null);
  assert.equal(ownerConfig({ ...valid, ADMIN_OWNER_PASSWORD_HASH: "bad" }), null);
  assert.equal(ownerConfig({ ...valid, ADMIN_OWNER_SESSION_SECRET: "short" }), null);
  assert.equal(ownerConfig({ ...valid, APP_BASE_URL: "http://clinic.example.org" }), null);
});