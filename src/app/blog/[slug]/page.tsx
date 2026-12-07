import EditorialBackdrop from "@/components/layout/EditorialBackdrop";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlogCover from "@/components/blog/BlogCover";
import MarkdownBody from "@/components/blog/MarkdownBody";
import { publishedBlogPost, publishedBlogPosts } from "@/lib/content";
import { pageMetadata } from "@/lib/site-metadata";
import { seedBlogPosts } from "@/data/blogs";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return seedBlogPosts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await publishedBlogPost(slug);
  if (!post) return { title: "Article not found" };
  return pageMetadata(`/blog/${post.slug}`, post.title, post.excerpt);
}

export default async function BlogArticle({ params }: Props) {
  const { slug } = await params;
  const [post, posts] = await Promise.all([publishedBlogPost(slug), publishedBlogPosts()]);
  if (!post) notFound();
  const related = posts.filter((entry) => entry.slug !== post.slug).slice(0, 3);

  return (
    <div className="relative bg-background text-foreground">
      <EditorialBackdrop src="/images/editorial/journal.webp" />
      <article className="relative mx-auto max-w-4xl px-6 py-12 sm:px-8 sm:py-16">
        <Link href="/blog" className="font-body text-sm font-semibold text-primary underline decoration-accent underline-offset-4">
          Back to Blog
        </Link>
        <p className="mt-8 flex items-center gap-4 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          <span className="h-px w-10 bg-accent" aria-hidden="true" />
          {post.tags.join(" · ")}
        </p>
        <h1 className="mt-4 font-heading text-5xl font-medium leading-tight text-primary sm:text-6xl">{post.title}</h1>
        <p className="mt-4 font-body text-sm text-muted">{post.readMinutes} min read · {new Date(post.publishedAt).toLocaleDateString("en-NP")}</p>
        <div className="mt-8 overflow-hidden rounded-lg border border-border bg-surface p-3">
          <BlogCover src={post.coverImage} alt={`Cover illustration for ${post.title}`} sizes="(min-width: 768px) 800px, 100vw" />
        </div>
        {post.coverImage && post.imageCredit && <p className="mt-2 text-xs text-muted">Image credit: {post.imageCredit}</p>}
        <div className="mt-10">
          <MarkdownBody markdown={post.bodyMarkdown} />
        </div>
        <aside className="mt-10 rounded-lg border border-border bg-surface p-3">
          <div className="rounded-md border border-accent/60 p-6">
            <h2 className="font-heading text-2xl font-semibold text-primary">Source &amp; attribution</h2>
            <p className="mt-3 font-body text-sm">
              Based on <a href={post.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-accent underline-offset-4">{post.sourceName}</a>.
              {" "}Source material is available under {post.license}. This article is a summary; consult the original source for details.
            </p>
          </div>
        </aside>
        <p className="mt-6 font-body text-xs text-muted">General information, not medical advice.</p>
      </article>
      {related.length > 0 && (
        <section className="border-t border-border bg-surface">
          <div className="mx-auto max-w-7xl px-6 py-10 sm:px-8">
            <h2 className="font-heading text-3xl font-semibold text-primary">More articles</h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-3">
              {related.map((entry) => (
                <li key={entry.id}>
                  <Link href={`/blog/${entry.slug}`} className="block rounded-lg border border-border bg-background p-5 font-heading text-xl font-semibold text-primary hover:border-accent">
                    {entry.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
