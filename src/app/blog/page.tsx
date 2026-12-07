import RevealItem from "@/components/layout/RevealItem";
import EditorialBackdrop from "@/components/layout/EditorialBackdrop";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import BlogCover from "@/components/blog/BlogCover";
import { publishedBlogPosts } from "@/lib/content";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata: Metadata = pageMetadata(
  "/blog",
  "Ayurveda & Wellness Blog",
  "General background articles on Ayurveda and wellness, with sources and licensing noted.",
);

export default async function BlogPage() {
  const posts = await publishedBlogPosts();

  return (
    <div className="relative bg-background text-foreground">
      <EditorialBackdrop src="/images/editorial/journal.webp" />
      <div className="relative mx-auto max-w-7xl px-6 py-12 sm:px-8 sm:py-16 lg:px-10">
        <header className="max-w-3xl">
          <p className="flex items-center gap-4 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            <span className="h-px w-10 bg-accent" aria-hidden="true" />
            Journal
          </p>
          <h1 className="mt-5 font-heading text-5xl font-medium text-primary sm:text-6xl">Ayurveda &amp; Wellness</h1>
          <p className="mt-5 font-body leading-relaxed">
            Explore introductory articles with source attribution. Content is informational and is not medical advice.
          </p>
        </header>

        {posts.length ? (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, index) => (
              <RevealItem key={post.id} index={index}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface p-3 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  <BlogCover src={post.coverImage} alt={`Cover illustration for ${post.title}`} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" />
                  <div className="flex flex-1 flex-col rounded-md border border-accent/60 p-5">
                    <div className="flex flex-wrap gap-2">
                      {post.tags.map((tag) => (
                        <span key={tag} className="rounded-full bg-secondary px-3 py-1 font-body text-xs font-semibold text-primary">{tag}</span>
                      ))}
                    </div>
                    <h2 className="mt-4 font-heading text-2xl font-semibold leading-tight text-primary">{post.title}</h2>
                    <p className="mt-3 font-body text-sm leading-relaxed text-muted">{post.excerpt}</p>
                    <span className="mt-auto flex items-center justify-between gap-3 pt-6 font-body text-xs font-semibold text-primary">
                      <span>{post.readMinutes} min read</span>
                      <span className="inline-flex items-center gap-2">Read article <ArrowRight aria-hidden="true" className="h-4 w-4" /></span>
                    </span>
                  </div>
                </Link>
              </RevealItem>
            ))}
          </ul>
        ) : (
          <div className="mt-10 rounded-lg border border-border bg-surface p-3">
            <div className="rounded-md border border-accent/60 p-8 text-center">
              <h2 className="font-heading text-3xl font-semibold text-primary">Articles are being prepared</h2>
              <p className="mt-3 font-body text-sm text-muted">Please check back soon for practitioner-reviewed content.</p>
            </div>
          </div>
        )}
        <p className="mt-10 border-t border-border pt-5 font-body text-xs text-muted">
          General information, not medical advice. Source and licence details are listed on each article.
        </p>
      </div>
    </div>
  );
}
