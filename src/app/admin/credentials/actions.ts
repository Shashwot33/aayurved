"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getStaffAccess } from "@/lib/admin/auth";
import { credentialsWritable, deleteCredential, publishCredential } from "@/lib/db/credentials";

const path = "/admin/credentials";

async function requireWriteAccess() {
  const access = await getStaffAccess();
  if (access.status !== "authorized") redirect("/admin/login");
  if ((await headers()).get("origin") !== access.origin || !credentialsWritable()) redirect(path + "?status=unavailable");
}

export async function addCertificate(form: FormData) {
  await requireWriteAccess();
  const title = form.get("title");
  const document = form.get("certificate");
  if (typeof title !== "string" || !(document instanceof File)) redirect(path + "?status=invalid");
  const saved = await publishCredential(title.trim(), document).then(() => true).catch(() => false);
  redirect(path + (saved ? "?status=published" : "?status=invalid"));
}

export async function removeCertificate(form: FormData) {
  await requireWriteAccess();
  const id = form.get("id");
  const removed = typeof id === "string" && await deleteCredential(id).catch(() => false);
  redirect(path + (removed ? "?status=removed" : "?status=unavailable"));
}
