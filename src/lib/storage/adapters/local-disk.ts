import "server-only";

import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, link, mkdir, open, rm, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { Readable } from "node:stream";
import { matchesSignature, mediaExtensions, maxVideoMB } from "../media.ts";
import type { StorageProvider } from "../types.ts";

const directory = resolve("public/uploads/reviews");

function pathFor(key: string) {
  if (!/^[a-f0-9-]{36}\.(mp4|webm|jpg|png|webp)$/.test(key)) throw new Error("Invalid review media key.");
  return resolve(directory, key);
}

export const localStorage: StorageProvider = {
  async createUploadTarget(spec) {
    const key = randomUUID() + "." + mediaExtensions[spec.contentType];
    return { uploadUrl: "/api/admin/upload", method: "POST", key, publicUrl: this.publicUrl(key) };
  },
  publicUrl(key) {
    return "/review-media/" + key;
  },
  async check() {
    await access("public");
    await access(directory).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  },
  async put({ key, kind, contentType, body, size: expectedSize }) {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_STORE !== "true") {
      throw new Error("Local review uploads are disabled in production.");
    }
    const mediaKey = key ?? randomUUID() + "." + mediaExtensions[contentType];
    const destination = pathFor(mediaKey);
    const temporary = destination + "." + randomUUID() + ".tmp";
    const limit = (kind === "video" ? maxVideoMB() : 3) * 1024 * 1024;
    await mkdir(directory, { recursive: true });
    try {
      const file = await open(temporary, "wx");
      let size = 0;
      let signature = Buffer.alloc(0);
      try {
        const chunks = Buffer.isBuffer(body) ? [body] : Readable.fromWeb(body as import("node:stream/web").ReadableStream);
        for await (const chunk of chunks) {
          const bytes = Buffer.from(chunk);
          size += bytes.length;
          if (size > limit) throw new Error("The upload exceeds the size limit.");
          if (signature.length < 4096) signature = Buffer.concat([signature, bytes.subarray(0, 4096 - signature.length)]);
          let offset = 0;
          while (offset < bytes.length) {
            offset += (await file.write(bytes, offset, bytes.length - offset)).bytesWritten;
          }
        }
        if (expectedSize !== undefined && size !== expectedSize) throw new Error("The upload ended before the selected file was received.");
        if (!matchesSignature(signature, contentType)) throw new Error("The file contents do not match the selected type.");
      } finally {
        await file.close();
      }
      await link(temporary, destination);
      return { key: mediaKey, publicUrl: this.publicUrl(mediaKey) };
    } finally {
      await rm(temporary, { force: true });
    }
  },
  async verify(key, spec) {
    const file = await stat(pathFor(key));
    if (!file.isFile() || file.size !== spec.size || !key.endsWith("." + mediaExtensions[spec.contentType])) {
      throw new Error("The uploaded file could not be verified.");
    }
  },
  async remove(key) {
    await rm(pathFor(key), { force: true });
  },
  async serve(key, range) {
    const path = pathFor(key);
    const { size } = await stat(path);
    const contentType = Object.entries(mediaExtensions).find(([, extension]) => key.endsWith("." + extension))?.[0];
    const headers = new Headers({
      "Content-Type": contentType ?? "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    let start = 0;
    let end = size - 1;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (match && (match[1] || match[2])) {
        start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
        if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
      }
      if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || start > end) {
        headers.set("Content-Range", `bytes */${size}`);
        return new Response(null, { status: 416, headers });
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    }
    headers.set("Content-Length", String(end - start + 1));
    const stream = Readable.toWeb(createReadStream(path, { start, end }));
    return new Response(stream as ReadableStream<Uint8Array>, { status: range ? 206 : 200, headers });
  },
};
