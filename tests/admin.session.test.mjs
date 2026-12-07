import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createOwnerSession,
  verifyOwnerSession,
} from "../src/lib/admin/session.ts";

const secret = "a".repeat(64);

test("valid owner session is accepted", async () => {
  const token = await createOwnerSession(secret);
  assert.equal(await verifyOwnerSession(token, secret), true);
});

test("invalid sessions are rejected", async () => {
  const token = await createOwnerSession(secret);

  assert.equal(await verifyOwnerSession(token, "b".repeat(64)), false);
  assert.equal(await verifyOwnerSession("invalid", secret), false);
  assert.equal(await verifyOwnerSession(undefined, secret), false);
  assert.equal(await verifyOwnerSession(token, "short"), false);

  await assert.rejects(createOwnerSession("short"));
});

test("expired owner sessions are rejected", async () => {
  const token = await createOwnerSession(secret);
  const { jwtVerify } = await import("jose");

  await assert.rejects(
    jwtVerify(token, Uint8Array.from({ length: 32 }, () => 0xaa), {
      issuer: "kanchan-owner-admin",
      audience: "kanchan-admin-session",
      currentDate: new Date(Date.now() + 2 * 60 * 60 * 1000),
    }),
  );
});