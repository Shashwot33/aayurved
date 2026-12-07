import assert from "node:assert/strict";
import test from "node:test";
import { ownerConfig } from "../src/lib/admin/owner-config.ts";

test("production refuses plaintext recovery credentials with otherwise valid settings", () => {
  const env = {
    NODE_ENV: "production",
    ADMIN_PASSWORD: "fixture-plain-password",
    SESSION_SECRET: "ab".repeat(32),
    APP_BASE_URL: "https://example.test",
  };
  assert.equal(ownerConfig(env), null);
  assert.ok(ownerConfig({ ...env, NODE_ENV: "development" }));
});
