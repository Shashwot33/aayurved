import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("sign-out invalidates a copied token and removing an owner invalidates every session for that owner", async (t) => {
  const cwd = process.cwd();
  const directory = await mkdtemp(join(tmpdir(), "kanchan-session-test-"));
  const database = process.env.DATABASE_OWNER_ACCOUNTS_URL;
  const environment = process.env.NODE_ENV;
  delete process.env.DATABASE_OWNER_ACCOUNTS_URL;
  process.env.NODE_ENV = "test";
  process.chdir(directory);
  t.after(async () => {
    process.chdir(cwd);
    if (database !== undefined) process.env.DATABASE_OWNER_ACCOUNTS_URL = database;
    if (environment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = environment;
    await rm(directory, { recursive: true, force: true });
  });

  const { inviteOwner, listOwnerAccounts, removeOwner } = await import("../src/lib/admin/owner-accounts.ts");
  const { issueSession, readSession, revokeSessions } = await import("../src/lib/admin/session-store.ts");
  const config = { username: "fixture", passwordHash: "fixture-hash", sessionSecret: "ab".repeat(32) };
  const agent = "fixture agent";
  const recovery = await issueSession(config, agent, null);
  assert.ok(await readSession(config, recovery, agent, false));
  await revokeSessions({ token: recovery });
  assert.equal(await readSession(config, recovery, agent, false), null);

  assert.equal(await inviteOwner("+9779800000000"), true);
  const [{ id }] = await listOwnerAccounts();
  const first = await issueSession(config, agent, id);
  const second = await issueSession(config, agent, id);
  assert.equal((await readSession(config, first, agent, true)).account_id, id);
  assert.equal((await readSession(config, second, agent, false)).account_id, id);
  await removeOwner(id);
  assert.equal(await readSession(config, first, agent, false), null);
  assert.equal(await readSession(config, second, agent, false), null);
});
