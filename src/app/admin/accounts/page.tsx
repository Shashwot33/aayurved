import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { listOwnerAccounts } from "@/lib/admin/owner-accounts";
import { ownerSmsConfigured } from "@/lib/admin/owner-sms";
import StaffShell from "../StaffShell";
import { inputClass, primaryClass, secondaryClass } from "../reviews/styles";
import { addOwnerInvitation, revokeOwnerInvitation } from "./actions";

const notices: Record<string, string> = {
  invited: "Mobile number approved. Share the registration link with the owner.",
  phone: "Enter a valid mobile number with its country code.",
  capacity: "The two owner slots are full, or this number already has an invitation.",
  removed: "Owner access removed.",
  storage: "The account store could not save this change.",
};

export default async function AccountsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const access = await getStaffAccess();
  if (access.status !== "authorized" || access.subject !== "owner") notFound();
  const { notice } = await searchParams;
  const accounts = await listOwnerAccounts().catch(() => null);
  return (
    <StaffShell name={access.name}>
      <h1 className="font-heading text-4xl text-primary">Owner accounts</h1>
      <p className="mt-3 text-muted">Use your existing sign-in for recovery. Two clinic owners can register with approved mobile numbers.</p>
      <div className="my-5 rounded-lg border border-border bg-surface p-4">
        <p className="font-semibold text-primary">Superadmin · Recovery account</p>

      </div>
      {!ownerSmsConfigured() && <p className="mb-4 text-sm text-muted">Connect Twilio Verify to send real SMS codes.</p>}
      {notice && Object.hasOwn(notices, notice) && <p role="status" className="mb-4 rounded-md border border-border bg-surface p-3 text-sm">{notices[notice]}</p>}
      {accounts ? <>
        <h2 className="mb-3 font-heading text-3xl text-primary">Clinic owners ({accounts.length}/2)</h2>
        {!!accounts.length && <ul className="mb-5 divide-y divide-border rounded-lg border border-border bg-surface">
          {accounts.map(({ id, name, phone }) => <li key={id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div><p className="font-semibold">{name ?? "Awaiting registration"}</p><p className="text-sm text-muted">{phone}</p></div>
            <form action={revokeOwnerInvitation}>
              <input name="id" type="hidden" value={id} />
              <button className={secondaryClass}>Remove access</button>
            </form>
          </li>)}
        </ul>}
        {accounts.length < 2 && <form action={addOwnerInvitation} className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm font-semibold">Owner mobile number
            <input type="tel" name="phone" maxLength={32} className={inputClass} autoComplete="off" placeholder="+977" required />
          </label>
          <button className={primaryClass}>Approve number</button>
        </form>}
        <Link href="/admin/login/phone" className="mt-6 inline-block text-sm font-semibold text-primary underline">Owner registration and sign-in</Link>
      </> : <p role="alert">Configure the owner account database to manage invitations.</p>}
    </StaffShell>
  );
}
