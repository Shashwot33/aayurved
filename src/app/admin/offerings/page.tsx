import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { adminOfferings, offeringsWritable } from "@/lib/db/offerings";
import StaffShell from "../StaffShell";
import DeletePackageForm from "./DeletePackageForm";
import OfferingForm from "./OfferingForm";
import { secondaryClass } from "../reviews/styles";

export default async function OfferingsPage({ searchParams }: { searchParams: Promise<{ kind?: string; edit?: string; notice?: string }> }) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") redirect("/admin/login");
  const { kind, edit, notice } = await searchParams;
  const items = await adminOfferings().catch((error) => {
    console.error("Could not load catalog offerings", error);
    return null;
  });
  const canWrite = offeringsWritable();
  const item = items?.find((record) => record.kind === kind && record.slug === edit);
  if (items && edit && !item) notFound();
  return (
    <StaffShell name={access.name}>
      <h1 className="font-heading text-4xl text-primary">{item ? "Edit listing" : "Add a service or package"}</h1>
      <p className="my-4 text-sm text-muted">Add a photo and description, then publish when the listing is ready.</p>
      {notice === "deleted" && <p role="status" className="my-4 rounded-md border border-border bg-surface p-3 text-sm">Package deleted.</p>}
      {notice === "missing" && <p role="status" className="my-4 text-sm text-muted">That package no longer exists.</p>}
      {notice === "delete-error" && <p role="alert" className="my-4 text-sm">Could not delete this package.</p>}
      {items && canWrite ? <OfferingForm key={item?.slug ?? "new"} item={item ?? null} /> :
        <p role="alert" className="rounded-lg border border-border bg-surface p-4">
          {items ? "Catalog publishing is disabled in this deployment." : "The editorial catalog is unavailable."}
        </p>}
      {item && <Link href="/admin/offerings" className={secondaryClass + " mt-4"}>Add another listing</Link>}
      {!!items?.length && <section className="mt-8">
        <h2 className="font-heading text-3xl text-primary">Added listings</h2>
        <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-surface">
          {items.map((entry) => <li key={entry.kind + entry.slug} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div><p className="font-semibold">{entry.name}</p><p className="text-sm capitalize text-muted">{entry.kind} · {entry.published ? "Published" : "Draft"}</p></div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/admin/offerings?kind=${entry.kind}&edit=${entry.slug}`} className={secondaryClass}>Edit</Link>
              {canWrite && entry.kind === "package" && <DeletePackageForm slug={entry.slug} name={entry.name} />}
            </div>
          </li>)}
        </ul>
      </section>}
    </StaffShell>
  );
}
