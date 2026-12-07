import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hashAdminPassword,
  verifyAdminPassword,
} from "../src/lib/admin/password.ts";

test("owner password is securely hashed and verified", async () => {
  const password = "Strong-Owner-Test-Password-2026!";
  const hash = await hashAdminPassword(password);

  assert.notEqual(hash, password);
  assert.equal(await verifyAdminPassword(password, hash), true);
  assert.equal(await verifyAdminPassword("WrongPassword123!", hash), false);
  assert.equal(await verifyAdminPassword(password, "invalid"), false);
});

test("weak or oversized passwords are rejected", async () => {
  await assert.rejects(hashAdminPassword("short"));
  await assert.rejects(hashAdminPassword("x".repeat(1025)));
});