import "server-only";

import type { UploadSpec } from "./types.ts";

export const mediaExtensions: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function maxVideoMB() {
  const value = Number(process.env.MAX_VIDEO_MB);
  return Number.isSafeInteger(value) && value > 0 && value <= 1024 ? value : 100;
}

export function validateUpload({ kind, contentType, size }: UploadSpec) {
  if (!(kind === "video" || kind === "poster") ||
      !Object.hasOwn(mediaExtensions, contentType) ||
      !contentType.startsWith(kind === "video" ? "video/" : "image/")) {
    throw new Error("Choose an MP4 or WebM video, or a JPEG, PNG or WebP poster.");
  }
  const limit = kind === "video" ? maxVideoMB() : 3;
  if (!Number.isSafeInteger(size) || size <= 0 || size > limit * 1024 * 1024) {
    throw new Error(`The ${kind} must be between 1 byte and ${limit} MB.`);
  }
}

export function matchesSignature(bytes: Buffer, contentType: string) {
  switch (contentType) {
    case "video/mp4": return bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp";
    case "video/webm": return bytes.subarray(0, 4).toString("hex") === "1a45dfa3" &&
      bytes.indexOf(Buffer.from([0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6d])) >= 0;
    case "image/jpeg": return bytes.subarray(0, 3).toString("hex") === "ffd8ff";
    case "image/png": return bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    case "image/webp": return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    default: return false;
  }
}
