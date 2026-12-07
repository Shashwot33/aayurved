import Link from "next/link";
import { redirect } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { reviewRepo } from "@/lib/db";
import { reviewMediaUrl } from "@/lib/storage";
import { hasProductionLocalStore } from "@/lib/reviews/server";
import { LocalReviewWarning } from "./ReviewHealth";
import ReviewTable from "./ReviewTable";
import { inputClass, primaryClass, secondaryClass } from "./styles";
import StaffShell from "../StaffShell";

type Query = { q?: string; type?: string; status?: string; page?: string };
const pageSize = 10;

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") redirect("/admin/login");
  const query = await searchParams;
  const search = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const type = query.type === "video" || query.type === "text" ? query.type : undefined;
  const status = query.status === "published" || query.status === "draft" ? query.status : undefined;
  const requestedPage = Number(query.page);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, 100000) : 1;

  function pageLink(next: number) {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (type) params.set("type", type);
    if (status) params.set("status", status);
    if (next > 1) params.set("page", String(next));
    return "/admin/reviews" + (params.size ? "?" + params : "");
  }

  const result = await reviewRepo.list({ search, type, status, limit: pageSize, offset: (page - 1) * pageSize }).catch((error) => {
    console.error("Could not load admin reviews", error);
    return null;
  });
  const last = Math.max(1, Math.ceil((result?.total ?? 0) / pageSize));
  if (result && page > last) redirect(pageLink(last));

  return (
    <StaffShell name={access.name}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-4xl text-primary">Reviews</h1>
        <Link href="/admin/reviews/new" className={primaryClass}>Add a review</Link>
      </div>
      <LocalReviewWarning />
      <form action="/admin/reviews" className="mt-6 flex flex-wrap items-end gap-3">
        <label className="grid flex-1 gap-1 text-sm font-semibold">Search reviews
          <input type="search" name="q" defaultValue={search} maxLength={120} className={inputClass} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Type
          <select name="type" defaultValue={type ?? ""} className={inputClass}>
            <option value="">All types</option><option value="video">Video</option><option value="text">Text</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">Status
          <select name="status" defaultValue={status ?? ""} className={inputClass}>
            <option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
          </select>
        </label>
        <button className={secondaryClass}>Apply filters</button>
      </form>
      {result ? (
        <>
          {result.total === 0 && <p className="mt-6 rounded-lg border border-border bg-surface p-5 text-muted">
            {search || type || status ? "No reviews match these filters." : "No reviews have been added."}
          </p>}
          <ReviewTable blocked={hasProductionLocalStore() && process.env.ALLOW_LOCAL_STORE !== "true"}
            rows={result.items.map((row) => ({
              id: row.id, title: row.title, type: row.type, customerName: row.customerName,
              poster: reviewMediaUrl(row, "poster"), isPublished: row.isPublished, createdAt: row.createdAt, sortOrder: row.sortOrder,
            }))} />
          {last > 1 && <nav aria-label="Review pages" className="mt-5 flex flex-wrap items-center gap-3 text-sm">
            {page > 1 && <Link href={pageLink(page - 1)} className={secondaryClass}>Previous</Link>}
            <span>Page {page} of {last}</span>
            {page < last && <Link href={pageLink(page + 1)} className={secondaryClass}>Next</Link>}
          </nav>}
        </>
      ) : <p role="alert" className="mt-6 rounded-lg border border-accent bg-surface p-5">The reviews database is unavailable.</p>}
    </StaffShell>
  );
}

