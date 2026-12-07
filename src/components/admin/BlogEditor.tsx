"use client";

import { useActionState, useState } from "react";
import MarkdownBody from "@/components/blog/MarkdownBody";
import type { AdminBlogPost } from "@/lib/admin/content";

type Props = {
  post: AdminBlogPost | null;
  action: (message: string, formData: FormData) => Promise<string>;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function BlogEditor({ post, action }: Props) {
  const [message, submit, pending] = useActionState(action, "");
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(post?.slug));
  const [body, setBody] = useState(post?.bodyMarkdown ?? "");
  const [preview, setPreview] = useState(false);

  return (
    <form action={submit} className="mt-6 space-y-5">
      {post && <input type="hidden" name="id" value={post.id} />}
      <label className="block font-body text-sm font-semibold text-primary">
        Title
        <input
          required
          maxLength={180}
          name="title"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (!slugEdited) setSlug(slugify(event.target.value));
          }}
          className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground"
        />
      </label>
      <label className="block font-body text-sm font-semibold text-primary">
        Slug
        <input
          required
          maxLength={180}
          name="slug"
          value={slug}
          onChange={(event) => {
            setSlugEdited(true);
            setSlug(event.target.value);
          }}
          className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-mono text-sm font-normal text-foreground"
        />
      </label>
      <label className="block font-body text-sm font-semibold text-primary">
        Excerpt
        <textarea required maxLength={1000} name="excerpt" defaultValue={post?.excerpt ?? ""} rows={3} className="mt-2 w-full rounded-md border border-border bg-background p-3 font-normal text-foreground" />
      </label>
      <label className="block font-body text-sm font-semibold text-primary">
        Cover image URL (site image or Vercel Blob)
        <input name="coverImage" defaultValue={post?.coverImage ?? ""} maxLength={2048} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
      </label>
      <label className="block font-body text-sm font-semibold text-primary">
        Upload cover photo (JPEG, PNG or WebP, up to 3 MB)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full rounded-md border border-border bg-background p-2" />
      </label>
      <label className="block font-body text-sm font-semibold text-primary">
        Markdown body
        <textarea
          required
          name="bodyMarkdown"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={18}
          maxLength={100000}
          className="mt-2 w-full rounded-md border border-border bg-background p-3 font-mono text-sm font-normal text-foreground"
        />
      </label>
      <button type="button" onClick={() => setPreview((current) => !current)} className="min-h-10 rounded-full border border-primary px-4 font-body text-sm font-semibold text-primary">
        {preview ? "Hide preview" : "Show live preview"}
      </button>
      {preview && (
        <section aria-label="Markdown preview" className="rounded-lg border border-border bg-surface p-5">
          <MarkdownBody markdown={body} />
        </section>
      )}
      <label className="block font-body text-sm font-semibold text-primary">
        Tags (comma-separated)
        <input name="tags" defaultValue={post?.tags.join(", ") ?? ""} maxLength={500} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block font-body text-sm font-semibold text-primary">
          Source name
          <input required name="sourceName" defaultValue={post?.sourceName ?? ""} maxLength={200} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
        </label>
        <label className="block font-body text-sm font-semibold text-primary">
          Source URL
          <input required type="url" name="sourceUrl" defaultValue={post?.sourceUrl ?? ""} maxLength={2048} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
        </label>
        <label className="block font-body text-sm font-semibold text-primary">
          Licence
          <input required name="license" defaultValue={post?.license ?? ""} maxLength={300} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
        </label>
        <label className="block font-body text-sm font-semibold text-primary">
          Image credit
          <input name="imageCredit" defaultValue={post?.imageCredit ?? ""} maxLength={500} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
        </label>
      </div>
      <label className="flex items-center gap-3 font-body text-sm font-semibold text-primary">
        <input type="checkbox" name="published" defaultChecked={post?.status === "published"} className="h-4 w-4 accent-primary" />
        Publish this article
      </label>
      {message && <p role="alert" className="text-sm font-semibold text-primary">{message}</p>}
      <button disabled={pending} type="submit" className="min-h-12 rounded-full bg-primary px-8 font-body text-sm font-semibold text-background">
        {pending ? "Saving…" : "Save article"}
      </button>
    </form>
  );
}
