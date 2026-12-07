import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { findAdminPackage } from "@/lib/admin/packages";
import { adminWritesEnabled } from "@/lib/admin/security";
import StaffShell from "../../StaffShell";
import PackageForm from "./PackageForm";

export const dynamic = "force-dynamic";

export default async function PackageEditor({ params }: { params: Promise<{ id: string }> }) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") notFound();
  const { id } = await params;
  const entry = await findAdminPackage(access, id);
  if (!entry) notFound();
  const editable = adminWritesEnabled();

  return (
    <StaffShell name={access.name}>
      <h1 className="text-4xl">Edit package</h1>
      <p className="mt-3 break-words text-sm text-muted">Record {entry.id} | /services/packages/{entry.slug}</p>
      {!editable && <p className="mt-3 text-sm text-muted">Editing is disabled for this deployment.</p>}
      {entry.published && (
        <Link href={`/services/packages/${entry.slug}`} className="mt-3 inline-flex min-h-11 items-center underline">View public package page</Link>
      )}
      <div className="max-w-2xl"><PackageForm entry={entry} editable={editable} /></div>
    </StaffShell>
  );
}
