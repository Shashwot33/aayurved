import "server-only";

import { randomUUID } from "node:crypto";
import { del } from "@vercel/blob";
import pg from "pg";
import { getStaffAccess } from "./auth.ts";
import { localEditorialStore, localEditorialWritable } from "../db/editorial-local";
import { databaseOptions } from "../db/config.ts";

export type AdminBlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string | null;
  bodyMarkdown: string;
  readMinutes: number;
  tags: string[];
  sourceName: string;
  sourceUrl: string;
  license: string;
  imageCredit: string | null;
  status: "draft" | "published";
  publishedAt: string | null;
};

export const localBlog = localEditorialStore<AdminBlogPost>("articles");

function localBlogMode() {
  return (process.env.CONTENT_SOURCE ?? "static") === "static";
}

export function blogWritesEnabled() {
  return localBlogMode() ? localEditorialWritable() : process.env.CONTENT_ADMIN_WRITES_ENABLED === "true";
}

async function requireBlogWrites() {
  await requireContentAdmin();
  if (!blogWritesEnabled()) throw new Error("Blog publishing is disabled in this deployment.");
}

export type AdminReview = {
  id: string;
  title: string;
  firstName: string | null;
  caption: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
  published: boolean;
  displayOrder: number;
  publishedAt: string;
};

type BlogRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_image: string | null;
  body_markdown: string;
  read_minutes: number;
  tags: string[];
  source_name: string;
  source_url: string;
  license: string;
  image_credit: string | null;
  status: "draft" | "published";
  published_at: Date | string | null;
};

type ReviewRow = {
  id: string;
  title: string;
  first_name: string | null;
  caption: string | null;
  video_url: string;
  thumbnail_url: string | null;
  published: boolean;
  display_order: number;
  published_at: Date | string;
};

let pool: pg.Pool | undefined;

async function requireContentAdmin() {
  const access = await getStaffAccess();
  if (access.status !== "authorized") {
    throw new Error("Administrator authorization is required.");
  }
  return access;
}

async function requireContentWrites() {
  const access = await requireContentAdmin();
  if (
    process.env.CONTENT_ADMIN_WRITES_ENABLED !== "true" ||
    process.env.CONTENT_SOURCE !== "database"
  ) {
    throw new Error("Editorial administration requires database content mode and explicit write enablement.");
  }
  return access;
}

async function contentPool(): Promise<pg.Pool> {
  if (!pool) {
    pool = new pg.Pool({
      ...databaseOptions("DATABASE_CONTENT_WRITER_URL"),
      max: 3,
      allowExitOnIdle: true,
    });
    pool.on("error", () => console.error("Idle editorial database connection failed."));
  }
  return pool;
}

function toBlog(row: BlogRow): AdminBlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    coverImage: row.cover_image,
    bodyMarkdown: row.body_markdown,
    readMinutes: row.read_minutes,
    tags: row.tags,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    license: row.license,
    imageCredit: row.image_credit,
    status: row.status,
    publishedAt: row.published_at ? new Date(row.published_at).toISOString() : null,
  };
}

function toReview(row: ReviewRow): AdminReview {
  return {
    id: row.id,
    title: row.title,
    firstName: row.first_name,
    caption: row.caption,
    videoUrl: row.video_url,
    thumbnailUrl: row.thumbnail_url,
    published: row.published,
    displayOrder: row.display_order,
    publishedAt: new Date(row.published_at).toISOString(),
  };
}

export async function listAdminBlogPosts(): Promise<AdminBlogPost[]> {
  await requireContentAdmin();
  if (localBlogMode()) return localBlog.list();
  const database = await contentPool();
  const result = await database.query<BlogRow>(`
    SELECT id, slug, title, excerpt, cover_image, body_markdown, read_minutes,
           tags, source_name, source_url, license, image_credit, status, published_at
    FROM catalog.blog_posts
    ORDER BY updated_at DESC
  `);
  return result.rows.map(toBlog);
}

export async function findAdminBlogPost(id: string): Promise<AdminBlogPost | null> {
  await requireContentAdmin();
  if (localBlogMode()) return (await localBlog.list()).find((post) => post.id === id) ?? null;
  const database = await contentPool();
  const result = await database.query<BlogRow>(`
    SELECT id, slug, title, excerpt, cover_image, body_markdown, read_minutes,
           tags, source_name, source_url, license, image_credit, status, published_at
    FROM catalog.blog_posts
    WHERE id = $1
  `, [id]);
  return result.rows[0] ? toBlog(result.rows[0]) : null;
}

export async function listAdminReviews(): Promise<AdminReview[]> {
  await requireContentAdmin();
  const database = await contentPool();
  const result = await database.query<ReviewRow>(`
    SELECT id, title, first_name, caption, video_url, thumbnail_url,
           published, display_order, published_at
    FROM catalog.reviews
    ORDER BY display_order, created_at DESC
  `);
  return result.rows.map(toReview);
}

export async function findAdminReview(id: string): Promise<AdminReview | null> {
  await requireContentAdmin();
  const database = await contentPool();
  const result = await database.query<ReviewRow>(`
    SELECT id, title, first_name, caption, video_url, thumbnail_url,
           published, display_order, published_at
    FROM catalog.reviews
    WHERE id = $1
  `, [id]);
  return result.rows[0] ? toReview(result.rows[0]) : null;
}

function field(formData: FormData, name: string, maximum: number): string {
  const value = formData.get(name);
  if (typeof value !== "string") throw new Error(`Missing ${name}.`);
  const normalized = value.trim();
  if (normalized.length > maximum) throw new Error(`${name} is too long.`);
  return normalized;
}

function optionalField(formData: FormData, name: string, maximum: number): string | null {
  const value = field(formData, name, maximum);
  return value || null;
}

function validateHttpsUrl(value: string, fieldName: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${fieldName} must be a valid HTTPS URL.`);
  }
  if (url.protocol !== "https:") throw new Error(`${fieldName} must use HTTPS.`);
  return url.href;
}

function validateImage(value: string): string | null {
  if (!value) return null;
  if (value.startsWith("/images/") && !value.includes("..")) return value;
  if (/^\/editorial-media\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(value)) return value;
  const url = validateHttpsUrl(value, "Image URL");
  if (!url.includes(".public.blob.vercel-storage.com/")) {
    throw new Error("Use a site image or a Vercel Blob URL for the cover image.");
  }
  return url;
}

function isBlobUrl(value: string): boolean {
  try {
    return new URL(value).hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

function blogValues(formData: FormData): Omit<AdminBlogPost, "id"> {
  const title = field(formData, "title", 180);
  if (!title) throw new Error("Enter a title.");
  const requestedSlug = field(formData, "slug", 180);
  const slug = (requestedSlug || title)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Enter a valid slug.");

  const bodyMarkdown = field(formData, "bodyMarkdown", 100_000);
  if (!bodyMarkdown) throw new Error("Enter article content.");
  const words = bodyMarkdown.trim().split(/\s+/).length;
  const tags = field(formData, "tags", 500)
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 10);
  const sourceUrl = validateHttpsUrl(field(formData, "sourceUrl", 2048), "Source URL");
  const status = formData.get("published") === "on" ? "published" : "draft";
  const publishedAt = status === "published" ? new Date().toISOString() : null;
  const coverImage = validateImage(field(formData, "coverImage", 2048));

  return {
    slug,
    title,
    excerpt: field(formData, "excerpt", 1000),
    coverImage,
    bodyMarkdown,
    readMinutes: Math.max(1, Math.ceil(words / 220)),
    tags,
    sourceName: field(formData, "sourceName", 200),
    sourceUrl,
    license: field(formData, "license", 300),
    imageCredit: optionalField(formData, "imageCredit", 500),
    status,
    publishedAt,
  };
}

export async function createBlogPost(formData: FormData): Promise<string> {
  await requireBlogWrites();
  const input = blogValues(formData);
  if (!input.excerpt || !input.sourceName || !input.license) {
    throw new Error("Excerpt, source name, and licence are required.");
  }
  const id = randomUUID();
  if (localBlogMode()) {
    await localBlog.change((posts) => {
      if (posts.some((item) => item.slug === input.slug)) throw new Error("That article URL is already in use.");
      posts.unshift({ id, ...input });
    });
    return id;
  }
  const database = await contentPool();
  await database.query(`
    INSERT INTO catalog.blog_posts (
      id, slug, title, excerpt, cover_image, body_markdown, read_minutes,
      tags, source_name, source_url, license, image_credit, status, published_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
  `, [
    id, input.slug, input.title, input.excerpt, input.coverImage, input.bodyMarkdown,
    input.readMinutes, input.tags, input.sourceName, input.sourceUrl, input.license,
    input.imageCredit, input.status, input.publishedAt,
  ]);
  return id;
}

export async function updateBlogPost(id: string, formData: FormData): Promise<void> {
  await requireBlogWrites();
  const input = blogValues(formData);
  if (!input.excerpt || !input.sourceName || !input.license) {
    throw new Error("Excerpt, source name, and licence are required.");
  }
  if (localBlogMode()) {
    await localBlog.change((posts) => {
      const index = posts.findIndex((item) => item.id === id);
      if (index < 0) throw new Error("Article not found.");
      if (posts.some((item) => item.id !== id && item.slug === input.slug)) throw new Error("That article URL is already in use.");
      posts[index] = { id, ...input, publishedAt: input.publishedAt ? posts[index].publishedAt ?? input.publishedAt : null };
    });
    return;
  }
  const database = await contentPool();
  const result = await database.query(`
    UPDATE catalog.blog_posts
    SET slug = $2, title = $3, excerpt = $4, cover_image = $5, body_markdown = $6,
        read_minutes = $7, tags = $8, source_name = $9, source_url = $10,
        license = $11, image_credit = $12, status = $13,
        published_at = CASE WHEN $13 = 'published' THEN coalesce(published_at, $14::timestamptz) ELSE NULL END
    WHERE id = $1
  `, [
    id, input.slug, input.title, input.excerpt, input.coverImage, input.bodyMarkdown,
    input.readMinutes, input.tags, input.sourceName, input.sourceUrl, input.license,
    input.imageCredit, input.status, input.publishedAt,
  ]);
  if (result.rowCount !== 1) throw new Error("Article not found.");
}

export async function deleteBlogPost(id: string): Promise<void> {
  await requireBlogWrites();
  if (localBlogMode()) {
    await localBlog.change((posts) => {
      const index = posts.findIndex((post) => post.id === id);
      if (index >= 0) posts.splice(index, 1);
    });
    return;
  }
  const database = await contentPool();
  const result = await database.query("DELETE FROM catalog.blog_posts WHERE id = $1", [id]);
  if (result.rowCount !== 1) throw new Error("Article not found.");
}

function reviewValues(formData: FormData) {
  const title = field(formData, "title", 180);
  if (!title) throw new Error("Enter a title.");
  const videoUrl = validateHttpsUrl(field(formData, "videoUrl", 2048), "Video URL");
  const videoHost = new URL(videoUrl).hostname.toLowerCase();
  const allowedVideoHost =
    videoHost.endsWith(".public.blob.vercel-storage.com") ||
    videoHost === "youtube.com" ||
    videoHost.endsWith(".youtube.com") ||
    videoHost === "youtu.be" ||
    videoHost === "vimeo.com" ||
    videoHost.endsWith(".vimeo.com");
  if (!allowedVideoHost) throw new Error("Use a Vercel Blob, YouTube, or Vimeo video URL.");

  const thumbnail = optionalField(formData, "thumbnailUrl", 2048);
  return {
    title,
    firstName: optionalField(formData, "firstName", 80),
    caption: optionalField(formData, "caption", 1000),
    videoUrl,
    thumbnailUrl: thumbnail ? validateImage(thumbnail) : null,
    published: formData.get("published") === "on",
    displayOrder: Math.max(0, Math.min(999, Number(field(formData, "displayOrder", 5)) || 0)),
  };
}

export async function createReview(formData: FormData): Promise<void> {
  await requireContentWrites();
  const input = reviewValues(formData);
  const database = await contentPool();
  await database.query(`
    INSERT INTO catalog.reviews (
      id, title, first_name, caption, video_url, thumbnail_url, published, display_order
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  `, [
    randomUUID(), input.title, input.firstName, input.caption, input.videoUrl,
    input.thumbnailUrl, input.published, input.displayOrder,
  ]);
}

export async function updateReview(id: string, formData: FormData): Promise<void> {
  await requireContentWrites();
  const input = reviewValues(formData);
  const database = await contentPool();
  const result = await database.query(`
    UPDATE catalog.reviews
    SET title = $2, first_name = $3, caption = $4, video_url = $5,
        thumbnail_url = $6, published = $7, display_order = $8
    WHERE id = $1
  `, [
    id, input.title, input.firstName, input.caption, input.videoUrl,
    input.thumbnailUrl, input.published, input.displayOrder,
  ]);
  if (result.rowCount !== 1) throw new Error("Review not found.");
}

export async function deleteReview(id: string): Promise<void> {
  await requireContentWrites();
  const database = await contentPool();
  const existing = await database.query<Pick<ReviewRow, "video_url" | "thumbnail_url">>(
    "SELECT video_url, thumbnail_url FROM catalog.reviews WHERE id = $1",
    [id],
  );
  const review = existing.rows[0];
  if (!review) throw new Error("Review not found.");
  const assets = [review.video_url, review.thumbnail_url]
    .filter((url): url is string => Boolean(url))
    .filter(isBlobUrl);
  if (assets.length) {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      throw new Error("Blob storage is not configured; review files were not deleted.");
    }
    await del(assets);
  }
  const result = await database.query("DELETE FROM catalog.reviews WHERE id = $1", [id]);
  if (result.rowCount !== 1) throw new Error("Review not found.");
}
