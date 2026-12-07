import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { findAdminTherapy } from "@/lib/admin/therapies";
import { adminWritesEnabled } from "@/lib/admin/security";
import StaffShell from "../../StaffShell";
import TherapyForm from "./TherapyForm";
import TherapyImagePreview from "./TherapyImagePreview";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function TherapyEditor({ params }: Props) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") notFound();
  const { id } = await params;
  const therapy = await findAdminTherapy(access, id);
  if (!therapy) notFound();
  const editable = adminWritesEnabled();

  return (
    <StaffShell name={access.name}>
      <h1 className="text-4xl">Edit therapy</h1>
      <p className="mt-3 break-words text-sm text-muted">Record {therapy.id}{therapy.slug ? ` · /services/therapies/${therapy.slug}` : ""}</p>
      {!editable && <p className="mt-3 text-sm text-muted">Editing is disabled for this deployment.</p>}
      {therapy.published && therapy.slug && (
        <Link href={`/services/therapies/${therapy.slug}`} className="mt-3 inline-flex min-h-11 items-center underline">View public therapy page</Link>
      )}
      <div className="max-w-2xl">
        <TherapyImagePreview therapyId={therapy.id} therapyName={therapy.name} />
        <TherapyForm therapy={therapy} editable={editable} />
      </div>
    </StaffShell>
  );
}

