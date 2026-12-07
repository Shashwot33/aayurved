import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { passwordHashNeedsUpgrade, provisionPasswordHash, verifyArgonPassword } from "../src/lib/admin/argon-password.ts";

const pepper = "ab".repeat(32);
const password = "A long fixture pａssword";

test("provisioning checks the normalized password by hash prefix and verifies with the pepper", async () => {
  const prefix = createHash("sha1").update(password.normalize("NFKC")).digest("hex").slice(0, 5).toUpperCase();
  const hash = await provisionPasswordHash(password, pepper, async (url, options) => {
    assert.equal(url, "https://api.pwnedpasswords.com/range/" + prefix);
    assert.equal(options.headers["Add-Padding"], "true");
    return new Response("");
  });
  assert.match(hash, /^\$argon2id\$/);
  assert.equal(passwordHashNeedsUpgrade(hash), false);
  assert.equal(await verifyArgonPassword(password.normalize("NFKC"), hash, pepper), true);
  assert.equal(await verifyArgonPassword(password, hash, "cd".repeat(32)), false);
});

test("provisioning rejects short, common, and breached passwords", async () => {
  await assert.rejects(provisionPasswordHash("अ".repeat(11), pepper), /between 12 and 128 characters/);
  await assert.rejects(provisionPasswordHash("Password123!", pepper), /uncommon/);
  const suffix = createHash("sha1").update(password.normalize("NFKC")).digest("hex").slice(5).toUpperCase();
  await assert.rejects(provisionPasswordHash(password, pepper, async () => new Response(suffix + ":1")), /known breaches/);
});
