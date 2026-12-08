import assert from "node:assert/strict";
import test from "node:test";
import {
  absoluteMs, extendSession, idleMs, newSession, sessionValid, tokenHash,
} from "../src/lib/admin/session-record.ts";

const config = { username: "fixture", passwordHash: "fixture-hash", sessionSecret: "ab".repeat(32) };
const agent = "fixture user agent";
const start = 1_000_000;

test("enabling WhatsApp and changing the verified number invalidate prior password sessions", () => {
  const configured = { ...config, whatsappRevision: "initial" };
  const { row: oldSession } = newSession(config, agent, null, start);
  const { row: verifiedSession } = newSession(configured, agent, null, start);
  assert.equal(sessionValid(oldSession, configured, agent, start), false);
  assert.equal(sessionValid(verifiedSession, configured, agent, start), true);
  assert.equal(sessionValid(verifiedSession, { ...configured, whatsappRevision: "changed" }, agent, start), false);
});

test("a session stores the hash of a random, 32-byte token", () => {
  const { token, row } = newSession(config, agent, null, start);
  assert.equal(Buffer.from(token, "base64url").length, 32);
  assert.equal(row.token_hash, tokenHash(token));
  assert.notEqual(row.token_hash, token);
  assert.notEqual(newSession(config, agent, null, start).token, token);
});

test("idle activity can extend the session only until its absolute deadline", () => {
  const { row } = newSession(config, agent, null, start);
  assert.equal(sessionValid(row, config, agent, start + idleMs), false);
  for (let elapsed = idleMs - 1; elapsed < absoluteMs; elapsed += idleMs - 1) {
    assert.equal(sessionValid(row, config, agent, start + elapsed), true);
    extendSession(row, start + elapsed);
  }
  assert.equal(sessionValid(row, config, agent, start + absoluteMs - 1), true);
  assert.equal(sessionValid(row, config, agent, start + absoluteMs), false);
});

test("revocation, changed recovery credentials, secret rotation, and a different agent invalidate a session", () => {
  const { row } = newSession(config, agent, null, start);
  assert.equal(sessionValid(row, config, "another agent", start), false);
  assert.equal(sessionValid(row, { ...config, passwordHash: "updated" }, agent, start), false);
  assert.equal(sessionValid(row, { ...config, sessionSecret: "cd".repeat(32) }, agent, start), false);
  row.revoked_at = start;
  assert.equal(sessionValid(row, config, agent, start), false);
});
