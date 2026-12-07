import "server-only";

export type MediaKind = "video" | "poster";
export type UploadSpec = { kind: MediaKind; filename: string; contentType: string; size: number };
export type UploadTarget = {
  uploadUrl: string;
  method: "PUT" | "POST";
  headers?: Record<string, string>;
  fields?: Record<string, string>;
  key: string;
  publicUrl: string;
};

export interface StorageProvider {
  createUploadTarget(opts: UploadSpec): Promise<UploadTarget>;
  put?(opts: { key?: string; size?: number; kind: MediaKind; filename: string; contentType: string; body: Buffer | ReadableStream<Uint8Array> }): Promise<{ key: string; publicUrl: string }>;
  remove(key: string): Promise<void>;
  publicUrl(key: string): string;
  verify(key: string, spec: UploadSpec): Promise<void>;
  check(): Promise<void>;
  serve?(key: string, range: string | null): Promise<Response>;
}
