import "server-only";

import type { AdminBlogPost } from "@/lib/admin/content";
import { localEditorialStore } from "@/lib/db/editorial-local";
import { connection } from "next/server";
import pg from "pg";
import { seedBlogPosts } from "@/data/blogs";
import type { BlogPost, ReviewVideo } from "@/types/content";
import { CatalogDatabaseError, databaseOptions } from "@/lib/db/config";

let pool: pg.Pool | undefined;

function contentSource(): "static" | "database" {
  const source = process.env.CONTENT_SOURCE ?? "static";
  if (source !== "static" && source !== "database") {
    throw new Error("Set CONTENT_SOURCE to static or database.");
  }
  return source;
}

async function rows<Row extends pg.QueryResultRow>(
  sql: string,
  values: (string | number | boolean | null)[] = [],
): Promise<Row[]> {
  if (!pool) {
    pool = new pg.Pool({ ...databaseOptions("DATABASE_CONTENT_URL"), max: 5, allowExitOnIdle: true });
    pool.on("error", () => console.error("Idle public content database connection failed."));
  }
  try {
    return (await pool.query<Row>(sql, values)).rows;
  } catch {
    throw new CatalogDatabaseError("unavailable", "Published content is unavailable.");
  }
}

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
  published_at: Date | string;
};

function toBlogPost(row: BlogRow): BlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    coverImage: row.cover_image ?? seedBlogPosts.find(({ slug }) => slug === row.slug)?.coverImage ?? null,
    bodyMarkdown: row.body_markdown,
    readMinutes: row.read_minutes,
    tags: row.tags,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    license: row.license,
    imageCredit: row.image_credit,
    publishedAt: new Date(row.published_at).toISOString(),
  };
}

export async function publishedBlogPosts(): Promise<BlogPost[]> {
  if (contentSource() === "static") {
    await connection();
    const authored = (await localEditorialStore<AdminBlogPost>("articles").list())
      .filter((post): post is AdminBlogPost & { publishedAt: string } => post.status === "published" && Boolean(post.publishedAt));
    const newSlugs = new Set(authored.map((post) => post.slug));
    return [...authored, ...seedBlogPosts.filter((post) => !newSlugs.has(post.slug))].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }
  await connection();
  const result = await rows<BlogRow>(`
    SELECT id, slug, title, excerpt, cover_image, body_markdown, read_minutes,
           tags, source_name, source_url, license, image_credit, published_at
    FROM catalog.published_blog_posts
    ORDER BY published_at DESC, created_at DESC
  `);
  return result.map(toBlogPost);
}

export async function publishedBlogPost(slug: string): Promise<BlogPost | null> {
  if (contentSource() === "static") {
    return (await publishedBlogPosts()).find((post) => post.slug === slug) ?? null;
  }
  await connection();
  const [row] = await rows<BlogRow>(`
    SELECT id, slug, title, excerpt, cover_image, body_markdown, read_minutes,
           tags, source_name, source_url, license, image_credit, published_at
    FROM catalog.published_blog_posts
    WHERE slug = $1
  `, [slug]);
  return row ? toBlogPost(row) : null;
}

type ReviewRow = {
  id: string;
  title: string;
  first_name: string | null;
  caption: string | null;
  video_url: string;
  thumbnail_url: string | null;
  display_order: number;
  published_at: Date | string;
};

export async function publishedReviews(): Promise<ReviewVideo[]> {
  if (contentSource() === "static") return [];
  await connection();
  const result = await rows<ReviewRow>(`
    SELECT id, title, first_name, caption, video_url, thumbnail_url,
           display_order, published_at
    FROM catalog.published_reviews
    ORDER BY published_at DESC, display_order
  `);
  return result.map((row) => ({
    id: row.id,
    title: row.title,
    firstName: row.first_name,
    caption: row.caption,
    videoUrl: row.video_url,
    thumbnailUrl: row.thumbnail_url,
    displayOrder: row.display_order,
    publishedAt: new Date(row.published_at).toISOString(),
  }));
}
