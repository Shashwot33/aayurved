import "server-only";

// CONNECT YOUR FILE STORAGE HERE
import { localStorage } from "./adapters/local-disk.ts";
import { remoteStorage } from "./adapters/remote.ts";
import type { Review } from "../db/types.ts";
import type { MediaKind } from "./types.ts";

export const reviewStorageProvider = process.env.STORAGE_PROVIDER || "local";
export const storage = reviewStorageProvider === "local" ? localStorage : remoteStorage;

export function reviewMediaUrl(review: Review, kind: MediaKind) {
  const url = kind === "video" ? review.videoUrl : review.posterUrl;
  if (!url || reviewStorageProvider !== "local") return url;
  return "/review-media/" + review.id + "?kind=" + kind;
}
