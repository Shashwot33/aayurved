import assert from "node:assert/strict";
import test from "node:test";
import { MemoryRateLimiter, RedisRateLimiter } from "../src/lib/admin/rate-limiter.ts";

test("attempts from one IP and account pair do not affect another pair", async () => {
  const limiter = new MemoryRateLimiter();
  for (let attempt = 1; attempt <= 6; attempt++) {
    assert.equal(await limiter.record("pair:attacker:owner", 60_000), attempt);
  }
  assert.equal(await limiter.record("pair:owner:owner", 60_000), 1);
  await limiter.clear("pair:attacker:owner");
  assert.equal(await limiter.record("pair:attacker:owner", 60_000), 1);
});

test("two adapters see the same Redis window", {
  skip: !process.env.TEST_UPSTASH_REDIS_REST_URL || !process.env.TEST_UPSTASH_REDIS_REST_TOKEN,
}, async () => {
  const url = process.env.TEST_UPSTASH_REDIS_REST_URL;
  const token = process.env.TEST_UPSTASH_REDIS_REST_TOKEN;
  const first = new RedisRateLimiter(url, token);
  const second = new RedisRateLimiter(url, token);
  const key = "kanchan:test:" + crypto.randomUUID();
  try {
    assert.equal(await first.record(key, 30_000), 1);
    assert.equal(await second.record(key, 30_000), 2);
  } finally {
    await first.clear(key);
  }
});
