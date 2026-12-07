import assert from "node:assert/strict";
import { test } from "node:test";
import { createOwnerSession } from "../src/lib/admin/session.ts";
import { resolveOwnerAccess } from "../src/lib/admin/owner-access.ts";

const config = {
  email: "owner@example.com",
  passwordHash: "fixture",
  sessionSecret: "a".repeat(64),
  origin: "https://clinic.example.org",
};

test("valid owner session grants full admin identity", async () => {
  const token = await createOwnerSession(config.sessionSecret);
  assert.deepEqual(await resolveOwnerAccess(config, token), {
    status: "authorized",
    subject: "owner",
    name: "owner@example.com",
    origin: "https://clinic.example.org",
  });
});

test("missing, invalid and wrong-secret sessions are denied", async () => {
  assert.equal((await resolveOwnerAccess(null, undefined)).status, "unavailable");
  assert.equal((await resolveOwnerAccess(config, undefined)).status, "anonymous");
  assert.equal((await resolveOwnerAccess(config, "invalid")).status, "anonymous");

  const token = await createOwnerSession("b".repeat(64));
  assert.equal((await resolveOwnerAccess(config, token)).status, "anonymous");
});