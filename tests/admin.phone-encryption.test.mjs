import assert from "node:assert/strict";
import test from "node:test";
import { decryptPhone, encryptPhone, lookupPhone } from "../src/lib/admin/phone-encryption.ts";

test("phone lookup is deterministic while encrypted records are randomized and bound to the account", () => {
  const key = "ab".repeat(32);
  const phone = "+9779800000000";
  const ciphertext = encryptPhone(phone, "account-1", key);
  assert.notDeepEqual(encryptPhone(phone, "account-1", key), ciphertext);
  assert.equal(decryptPhone(ciphertext, "account-1", key), phone);
  assert.throws(() => decryptPhone(ciphertext, "account-2", key));
  assert.throws(() => decryptPhone(ciphertext, "account-1", "cd".repeat(32)));
  assert.equal(lookupPhone(phone, key), lookupPhone(phone, key));
  assert.notEqual(lookupPhone(phone, key), lookupPhone(phone, "cd".repeat(32)));
});
