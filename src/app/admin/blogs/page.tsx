import Link from "next/link";
import { getStaffAccess } from "@/lib/admin/auth";
import { blogWritesEnabled, listAdminBlogPosts } from "@/lib/admin/content";
import StaffShell from "../StaffShell";
import DeleteBlogForm from "@/components/admin/DeleteBlogForm";
import { removeBlog } from "./actions";

type Props = { searchParams: Promise<{ q?: string; status?: string; notice?: string }> };

export const dynamic = "force-dynamic";

export default async function AdminBlogsPage({ searchParams }: Props) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") {
    return (
      <section className="mx-auto max-w-lg rounded-xl border border-border bg-surface p-6">
        <h1 className="font-heading text-4xl text-primary">Blog administration</h1>
        <p className="mt-3 text-muted">Sign in with an authorized clinic account to continue.</p>
        <Link href="/admin/login" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-background">Sign in</Link>
      </section>
    );
  }

  const [{ q = "", status = "", notice = "" }, posts] = await Promise.all([
    searchParams,
    listAdminBlogPosts(),
  ]);
  const query = q.trim().toLowerCase();
  const filtered = posts.filter((post) =>
    (!query || `${post.title} ${post.slug} ${post.tags.join(" ")}`.toLowerCase().includes(query)) &&
    (!status || post.status === status),
  );
  const writesEnabled =
    blogWritesEnabled();

  return (
    <StaffShell name={access.name}>
      <h1 className="font-heading text-4xl text-primary">Blog management</h1>
      <p className="mt-3 text-sm text-muted">Manage article drafts, attribution, and publication.</p>
      {!writesEnabled && <p role="status" className="mt-4 rounded-md border border-border bg-surface p-4 text-sm">Editorial changes are disabled until the content database and storage settings are configured.</p>}
      {["created", "updated", "deleted"].includes(notice) && (
        <p role="status" className="mt-4 rounded-md border border-border bg-surface p-4 text-sm">Article {notice} successfully.</p>
      )}
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <form className="flex flex-wrap gap-3">
          <label className="font-body text-sm">Search
            <input name="q" defaultValue={q} className="mt-1 block min-h-10 rounded-md border border-border bg-background px-3" />
          </label>
          <label className="font-body text-sm">Status
            <select name="status" defaultValue={status} className="mt-1 block min-h-10 rounded-md border border-border bg-background px-3">
              <option value="">All</option><option value="draft">Draft</option><option value="published">Published</option>
            </select>
          </label>
          <button className="min-h-10 self-end rounded-full border border-primary px-4 text-sm font-semibold text-primary">Filter</button>
        </form>
        {writesEnabled && <Link href="/admin/blogs/new" className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-background">New article</Link>}
      </div>
      {filtered.length ? (
        <ul className="mt-6 divide-y divide-border rounded-lg border border-border bg-surface">
          {filtered.map((post) => (
            <li key={post.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="font-semibold text-primary">{post.title}</p>
                <p className="mt-1 break-all text-xs text-muted">/{post.slug} · {post.status} · {post.tags.join(", ")}</p>
              </div>
              <div className="flex items-center gap-3">
                {writesEnabled && <Link href={`/admin/blogs/${encodeURIComponent(post.id)}`} className="inline-flex min-h-10 items-center rounded-full border border-primary px-4 text-sm font-semibold text-primary">Edit</Link>}
                {writesEnabled && <DeleteBlogForm id={post.id} action={removeBlog} />}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-6 rounded-lg border border-border bg-surface p-5 text-sm text-muted">No articles match this filter.</p>}
    </StaffShell>
  );
}
