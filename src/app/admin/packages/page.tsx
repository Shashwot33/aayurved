import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { listAdminPackages } from "@/lib/admin/packages";
import { adminWritesEnabled } from "@/lib/admin/security";
import { formatCatalogPrice } from "@/lib/db/price";
import StaffShell from "../StaffShell";

export const dynamic = "force-dynamic";

export default async function PackagesAdminPage() {
  const access = await getStaffAccess();
  if (access.status !== "authorized") notFound();
  const packages = await listAdminPackages(access).catch(() => null);

  return (
    <StaffShell name={access.name}>
      <h1 className="text-4xl">Packages</h1>
      {!adminWritesEnabled() && <p className="mt-3 text-sm text-muted">Editing is disabled for this deployment.</p>}
      {packages === null && <p role="alert" className="mt-5">The package list is temporarily unavailable.</p>}
      {packages?.length === 0 && <p className="mt-5 text-muted">There are no package records to edit.</p>}
      {!!packages?.length && (
        <ul className="mt-6 divide-y divide-border rounded-lg border border-border bg-surface">
          {packages.map((entry) => (
            <li key={entry.id}>
              <Link href={`/admin/packages/${encodeURIComponent(entry.id)}`}
                className="flex min-h-16 flex-wrap items-center justify-between gap-3 p-4 hover:bg-secondary/40">
                <div>
                  <p className="break-words font-semibold text-primary">{entry.name}</p>
                  <p className="text-xs text-muted">{entry.duration_label} | Order {entry.display_order}</p>
                </div>
                <span className="text-sm text-muted">
                  {entry.published ? "Published" : "Unpublished"} | {formatCatalogPrice(entry.price_minor)}
                </span>
                <span className="inline-flex min-h-9 items-center rounded-full border border-primary px-4 text-sm font-semibold text-primary">
                  Edit
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </StaffShell>
  );
}
