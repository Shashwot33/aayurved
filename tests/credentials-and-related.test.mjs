import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { relatedServices } from "../src/lib/related-services.ts";

test("related services prefer published editorial picks and fill with the same category", () => {
  const current = { slug: "selected", category: "Massage", relatedSlugs: ["hidden", "picked", "picked", "selected"] };
  const picked = { slug: "picked", category: "Steam", relatedSlugs: [] };
  const matching = { slug: "matching", category: "Massage", relatedSlugs: [] };
  assert.deepEqual(relatedServices(current, [current, matching, picked]).map(({ slug }) => slug), ["picked", "matching"]);
});

test("a public certificate can be added, retrieved and removed, and mismatched formats are rejected", async (t) => {
  const original = process.cwd();
  const directory = await mkdtemp(join(tmpdir(), "kanchan-credential-test-"));
  process.chdir(directory);
  t.after(async () => {
    process.chdir(original);
    await rm(directory, { recursive: true, force: true });
  });
  const { publishCredential, listCredentials, readCredential, deleteCredential } = await import("../src/lib/db/credentials.ts");
  const bytes = Buffer.from("%PDF-1.7\nfixture");
  await assert.rejects(publishCredential("PAN Certificate", new File(["not a PDF"], "test.pdf", { type: "application/pdf" })));
  const id = await publishCredential("PAN Certificate", new File([bytes], "test.pdf", { type: "application/pdf" }));
  assert.deepEqual(await listCredentials(), [{ id, title: "PAN Certificate", content_type: "application/pdf" }]);
  assert.deepEqual((await readCredential(id)).document, bytes);
  assert.equal(await deleteCredential(id), true);
  assert.equal(await readCredential(id), null);
  assert.deepEqual(await listCredentials(), []);
});
