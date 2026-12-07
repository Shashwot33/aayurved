import assert from "node:assert/strict";
import { test } from "node:test";
import { LoginLimiter } from "../src/lib/admin/login-limit.ts";

test("login attempts are limited", () => {
  const limiter = new LoginLimiter();

  for (let i = 0; i < 5; i++) {
    assert.equal(limiter.check("client", 1000), true);
    limiter.fail("client", 1000);
  }

  assert.equal(limiter.check("client", 1000), false);
  assert.equal(limiter.check("other-client", 1000), true);
});

test("login limit expires and can be cleared", () => {
  const limiter = new LoginLimiter();

  for (let i = 0; i < 5; i++) limiter.fail("client", 1000);

  assert.equal(limiter.check("client", 1000), false);
  assert.equal(limiter.check("client", 1000 + 16 * 60 * 1000), true);

  limiter.fail("client", 1000);
  limiter.clear("client");

  assert.equal(limiter.check("client", 1000), true);
});