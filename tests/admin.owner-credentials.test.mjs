import assert from "node:assert/strict";
import { test } from "node:test";
import { hashAdminPassword } from "../src/lib/admin/password.ts";
import { verifyOwnerCredentials } from "../src/lib/admin/owner-credentials.ts";

test("only the owner's correct email and password are accepted", async () => {
  const password = "Secure-Test-Password-2026!";
  const config = {
    email: "owner@example.com",
    passwordHash: await hashAdminPassword(password),
    sessionSecret: "a".repeat(64),
    origin: "https://clinic.example.org",
  };

  assert.equal(await verifyOwnerCredentials(config, "OWNER@example.com", password), true);
  assert.equal(await verifyOwnerCredentials(config, "other@example.com", password), false);
  assert.equal(await verifyOwnerCredentials(config, "owner@example.com", "wrong"), false);
  assert.equal(await verifyOwnerCredentials(null, "owner@example.com", password), false);
  assert.equal(await verifyOwnerCredentials(config, null, password), false);
  assert.equal(await verifyOwnerCredentials(config, "owner@example.com", "x".repeat(1025)), false);
});