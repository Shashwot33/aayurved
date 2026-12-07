import "server-only";

import { reviewDatabaseProvider, reviewRepo } from "@/lib/db";
import { reviewStorageProvider, storage } from "@/lib/storage";

export function hasProductionLocalStore() {
  return process.env.NODE_ENV === "production" &&
    (reviewDatabaseProvider === "local" || reviewStorageProvider === "local");
}

export function requireReviewWrites() {
  if (hasProductionLocalStore() && process.env.ALLOW_LOCAL_STORE !== "true") {
    throw new Error("Local test storage: data will be lost on deploy. Writes require ALLOW_LOCAL_STORE=true.");
  }
}

export async function reviewHealth() {
  const [database, files] = await Promise.allSettled([
    reviewRepo.list({ limit: 1 }),
    storage.check(),
  ]);
  return {
    database: { provider: reviewDatabaseProvider, ready: database.status === "fulfilled" },
    storage: { provider: reviewStorageProvider, ready: files.status === "fulfilled" },
    localWarning: hasProductionLocalStore(),
  };
}
