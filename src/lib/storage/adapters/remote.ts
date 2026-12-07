import "server-only";

// CONNECT YOUR FILE STORAGE HERE
import type { StorageProvider } from "../types.ts";

function disconnected(): never {
  throw new Error("The remote review storage adapter needs to be connected.");
}

export const remoteStorage: StorageProvider = {
  async createUploadTarget() { return disconnected(); }, // TODO: Sign a short-lived, size-constrained upload.
  async verify() { return disconnected(); }, // TODO: Verify the uploaded object's length and file signature before accepting it.
  async remove() { return disconnected(); }, // TODO: Delete the object idempotently.
  publicUrl() { return disconnected(); }, // TODO: Map an object key to its delivery URL.
  async check() { return disconnected(); }, // TODO: Check the configured bucket.
};
