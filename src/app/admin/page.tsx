import { catalogSource } from "@/lib/catalog";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { ownerSmsEnabled } from "@/lib/admin/owner-sms";
import { listAdminTherapies } from "@/lib/admin/therapies";
import { formatCatalogPrice } from "@/lib/db/price";
import StaffShell from "./StaffShell";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const access = await getStaffAccess();

  if (access.status !== "authorized") redirect("/admin/login");

  const therapies = catalogSource() === "database" ? await listAdminTherapies(access).catch(() => null) : null;
  const publishedCount = therapies?.filter((therapy) => therapy.published).length ?? 0;
  const draftCount = therapies ? therapies.length - publishedCount : 0;

  return (
    <StaffShell name={access.name}>
      <h1 className="text-4xl">Clinic dashboard</h1>
      <p className="mt-3 text-muted">Manage services, packages, articles, guest reviews, and certificates.</p>

      {therapies !== null && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            { label: "Total therapies", count: therapies.length },
            { label: "Published", count: publishedCount },
            { label: "Unpublished", count: draftCount },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-border bg-surface p-5">
              <p className="text-sm text-muted">{stat.label}</p>
              <p className="mt-2 text-3xl font-semibold text-primary">{stat.count}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Content tools</h2>
        <div className="flex flex-wrap gap-3">
          {catalogSource() === "database" && <Link href="/admin/packages" className="inline-flex min-h-11 items-center rounded-full border border-primary px-5 font-semibold text-primary">Manage packages</Link>}
          <Link href="/admin/blogs" className="inline-flex min-h-11 items-center rounded-full border border-primary px-5 font-semibold text-primary">Manage blogs</Link>
          <Link href="/admin/offerings" className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground">Add service or package</Link>
          <Link href="/admin/reviews" className="inline-flex min-h-11 items-center rounded-full border border-primary px-5 font-semibold text-primary">Manage reviews</Link>
          <Link href="/admin/credentials" className="inline-flex min-h-11 items-center rounded-full border border-primary px-5 font-semibold text-primary">Manage certificates</Link>
        </div>
      </div>
      {therapies?.length === 0 && <p className="mt-5 text-muted">There are no therapy records to edit.</p>}
      {!!therapies?.length && (
        <ul className="mt-6 divide-y divide-border rounded-lg border border-border bg-surface">
          {therapies.map((therapy) => (
            <li key={therapy.id}>
              <Link href={`/admin/therapies/${encodeURIComponent(therapy.id)}`}
                className="flex min-h-16 flex-wrap items-center justify-between gap-3 p-4 hover:bg-secondary/40">
                <div>
                  <p className="font-semibold text-primary">{therapy.name}</p>
                  <p className="text-xs text-muted">{therapy.category_id} · Order {therapy.display_order}</p>
                </div>
                <span className="text-sm text-muted">
                  {therapy.published ? "Published" : "Unpublished"} · {therapy.price_minor === null ? "Package price" : formatCatalogPrice(therapy.price_minor)}
                </span>
                <span className="inline-flex min-h-9 items-center rounded-full border border-primary px-4 text-sm font-semibold text-primary">
                  Edit
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {access.subject === "owner" && ownerSmsEnabled() && <div className="mt-10 border-t border-border pt-6">
        <Link href="/admin/accounts" className="inline-flex min-h-11 items-center rounded-full border border-primary px-5 font-semibold text-primary">Manage owner accounts</Link>
      </div>}
    </StaffShell>
  );
}
