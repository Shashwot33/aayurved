const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_ENTRIES = 10000;

type Attempt = {
  count: number;
  expiresAt: number;
};

export class LoginLimiter {
  private attempts = new Map<string, Attempt>();

  check(key: string, now = Date.now()): boolean {
    const entry = this.attempts.get(key);
    if (!entry || entry.expiresAt <= now) {
      this.attempts.delete(key);
      return true;
    }
    return entry.count < MAX_ATTEMPTS;
  }

  fail(key: string, now = Date.now()): void {
    const existing = this.attempts.get(key);

    if (!existing || existing.expiresAt <= now) {
      if (this.attempts.size >= MAX_ENTRIES) {
        for (const [id, entry] of this.attempts) {
          if (entry.expiresAt <= now) this.attempts.delete(id);
        }
        if (this.attempts.size >= MAX_ENTRIES) {
          this.attempts.delete(this.attempts.keys().next().value!);
        }
      }

      this.attempts.set(key, {
        count: 1,
        expiresAt: now + WINDOW_MS,
      });
      return;
    }

    existing.count++;
  }

  clear(key: string): void {
    this.attempts.delete(key);
  }
}

export const ownerLoginLimiter = new LoginLimiter();