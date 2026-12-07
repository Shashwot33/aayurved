"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { inviteOwner, normalizeOwnerPhone, removeOwner } from "@/lib/admin/owner-accounts";
import { recordAuthEvent } from "@/lib/admin/session-store";

async function requireSuperadmin() {
  const access = await getStaffAccess();
  if (access.status !== "authorized" || access.subject !== "owner" ||
      (await headers()).get("origin") !== access.origin) redirect("/admin");
}

export async function addOwnerInvitation(form: FormData) {
  await requireSuperadmin();
  const phone = normalizeOwnerPhone(form.get("phone"));
  if (!phone) redirect("/admin/accounts?notice=phone");
  const result = await inviteOwner(phone).catch(() => null);
  if (result) await recordAuthEvent("owner invited");
  redirect("/admin/accounts?notice=" + (result === null ? "storage" : result ? "invited" : "capacity"));
}

export async function revokeOwnerInvitation(form: FormData) {
  await requireSuperadmin();
  const id = form.get("id");
  if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id)) redirect("/admin/accounts");
  const result = await removeOwner(id).then(() => true).catch(() => false);
  if (result) await recordAuthEvent("owner removed", id);
  redirect("/admin/accounts?notice=" + (result ? "removed" : "storage"));
}
