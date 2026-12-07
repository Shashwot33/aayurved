import { readFile } from "node:fs/promises";
import { readLocalReviews } from "../src/lib/db/adapters/local-json.ts";
import { reviewDatabaseProvider, reviewRepo } from "../src/lib/db/index.ts";
import { reviewStorageProvider } from "../src/lib/storage/index.ts";

async function migrate() {
  if (reviewDatabaseProvider !== "postgres" || reviewStorageProvider === "local") {
    throw new Error("Configure PostgreSQL and remote storage before migrating reviews.");
  }
  const manifest = ".data/review-media-migration.json";
  const manifestContents = await readFile(manifest, "utf8").catch((error) => {
    if (error.code === "ENOENT") return "{}";
    throw error;
  });
  const media = JSON.parse(manifestContents) as Record<string, { key: string; publicUrl: string }>;
  let inserted = 0;
  for (const { id, createdAt, updatedAt, ...input } of await readLocalReviews()) {
    if (await reviewRepo.getById(id)) continue;
    for (const kind of ["video", "poster"] as const) {
      const name = kind === "video" ? "videoStorageKey" : "posterStorageKey";
      const url = kind === "video" ? "videoUrl" : "posterUrl";
      const key = input[name];
      if (!key) continue;
      const uploaded = media[key];
      if (!uploaded?.key || !uploaded.publicUrl) throw new Error(`Re-upload ${key} and add its new key and URL to ${manifest}.`);
      input[name] = uploaded.key;
      input[url] = uploaded.publicUrl;
    }
    await reviewRepo.create(input, { id, createdAt, updatedAt });
    inserted++;
  }
  console.log(`Migrated ${inserted} review(s).`);
}

migrate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
