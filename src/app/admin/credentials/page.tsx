import Link from "next/link";
import { redirect } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { credentialsWritable, listCredentials } from "@/lib/db/credentials";
import StaffShell from "../StaffShell";
import { inputClass, primaryClass } from "../reviews/styles";
import { addCertificate } from "./actions";
import DeleteCertificateForm from "./DeleteCertificateForm";

export default async function AdminCredentials({ searchParams }: PageProps<"/admin/credentials">) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") redirect("/admin/login");
  const { status } = await searchParams;
  const rows = await listCredentials().catch(() => null);
  const writable = credentialsWritable() && rows !== null;
  const notice = status === "published" ? "Certificate published." : status === "removed" ? "Certificate deleted." :
    status === "invalid" ? "Could not publish. Check the title and upload a PDF, JPEG, PNG or WebP up to 3 MB." :
      status === "unavailable" ? "The requested change could not be saved." : null;

  return (
    <StaffShell name={access.name}>
      <h1 className="font-heading text-4xl">Our credentials</h1>
      <p className="mt-2 text-muted">Upload public copies of clinic certificates. Files appear on the website immediately after publishing.</p>
      {notice && <p role="status" className="mt-4 text-sm font-semibold text-primary">{notice}</p>}
      {writable ? (
        <form action={addCertificate} className="mt-6 grid gap-4 rounded-xl border border-border bg-surface p-5">
          <label className="grid gap-2 text-sm font-semibold">Certificate title
            <input name="title" className={inputClass} required minLength={2} maxLength={120} defaultValue="PAN Certificate" />
          </label>
          <label className="grid gap-2 text-sm font-semibold">Certificate file
            <input name="certificate" type="file" className={inputClass} required accept="application/pdf,image/jpeg,image/png,image/webp" />
            <span className="font-normal text-muted">PDF, JPEG, PNG or WebP, up to 3 MB.</span>
          </label>
          <button type="submit" className={primaryClass}>Publish certificate</button>
        </form>
      ) : <p className="mt-6 text-sm text-muted">Certificate publishing is unavailable in this deployment.</p>}
      {Boolean(rows?.length) && (
        <ul className="mt-6 grid gap-3">
          {rows?.map(({ id, title }) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
              <Link href={`/credentials/${id}`} prefetch={false} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">{title}</Link>
              {writable && <DeleteCertificateForm id={id} title={title} />}
            </li>
          ))}
        </ul>
      )}
    </StaffShell>
  );
}
