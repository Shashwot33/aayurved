import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { relatedServices } from "../src/lib/related-services.ts";
import { therapies } from "../src/data/therapies.ts";
import { packages } from "../src/data/packages.ts";

test("related services prefer published editorial picks and fill with the same category", () => {
  const current = { slug: "selected", category: "Massage", relatedSlugs: ["hidden", "picked", "picked", "selected"] };
  const picked = { slug: "picked", category: "Steam", relatedSlugs: [] };
  const matching = { slug: "matching", category: "Massage", relatedSlugs: [] };
  assert.deepEqual(relatedServices(current, [current, matching, picked]).map(({ slug }) => slug), ["picked", "matching"]);
});

test("every catalog entry has related choices, including stand-alone steam and its combinations", () => {
  const catalog = [...therapies, ...packages];
  for (const item of catalog) {
    const related = relatedServices(item, catalog);
    assert.ok(related.length >= 2, item.slug);
    assert.ok(!related.some(({ slug }) => slug === item.slug), item.slug);
  }
  const combination = packages.find(({ slug }) => slug === "ayurvedic-massage-sauna-steam");
  assert.ok(relatedServices(combination, catalog).some(({ slug }) => slug === "sauna-steam-single"));
  const newSteam = { slug: "new-steam", category: " steam & sauna ", relatedSlugs: [] };
  assert.ok(relatedServices(newSteam, catalog).some(({ slug }) => slug === "single-herbal-steam"));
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
