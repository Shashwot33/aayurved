import { randomUUID } from "node:crypto";

export interface RateLimiter {
  record(key: string, windowMs: number): Promise<number>;
  clear(key: string): Promise<void>;
}

export class MemoryRateLimiter implements RateLimiter {
  private entries = new Map<string, { times: number[]; expiry: number }>();

  async record(key: string, windowMs: number) {
    const now = Date.now();
    if (this.entries.size >= 10_000 && !this.entries.has(key)) {
      for (const [id, entry] of this.entries) {
        if (entry.expiry <= now) this.entries.delete(id);
      }
      if (this.entries.size >= 10_000) this.entries.delete(this.entries.keys().next().value!);
    }
    const times = (this.entries.get(key)?.times ?? []).filter((time) => time > now - windowMs);
    times.push(now);
    this.entries.set(key, { times, expiry: now + windowMs });
    return times.length;
  }

  async clear(key: string) {
    this.entries.delete(key);
  }
}

const slidingWindow = `
  local time = redis.call('TIME')
  local now = time[1] * 1000 + math.floor(time[2] / 1000)
  local window = tonumber(ARGV[1])
  redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window)
  redis.call('ZADD', KEYS[1], now, ARGV[2])
  redis.call('PEXPIRE', KEYS[1], window)
  return redis.call('ZCARD', KEYS[1])
`;

export class RedisRateLimiter implements RateLimiter {
  private readonly url: string;
  private readonly token: string;

  constructor(url: string, token: string) {
    this.url = url;
    this.token = token;
  }

  private async command(args: (string | number)[]) {
    const reply = await fetch(this.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args), cache: "no-store", signal: AbortSignal.timeout(3000),
    });
    if (!reply.ok) throw new Error("The shared rate limiter is unavailable.");
    const data = await reply.json() as { result?: unknown };
    if (typeof data.result !== "number" || !Number.isSafeInteger(data.result)) {
      throw new Error("Unexpected response from the shared rate limiter.");
    }
    return data.result;
  }

  record(key: string, windowMs: number) {
    return this.command(["EVAL", slidingWindow, 1, key, windowMs, randomUUID()]);
  }

  async clear(key: string) {
    await this.command(["DEL", key]);
  }
}

const local = new MemoryRateLimiter();

export function adminRateLimiter(): RateLimiter {
  if (process.env.NODE_ENV !== "production") return local;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url?.startsWith("https://") || !token) throw new Error("Configure the shared admin rate limiter.");
  return new RedisRateLimiter(url, token);
}
