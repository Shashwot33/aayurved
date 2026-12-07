"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getStaffAccess } from "@/lib/admin/auth";
import { submitPackageEdit, type PackageEditResult } from "@/lib/admin/packages";

const errors: Record<Exclude<PackageEditResult["status"], "saved">, string> = {
  denied: "Staff authorization is required. Sign in again and reload this page.",
  disabled: "Editing is disabled for this deployment.",
  invalid: "Check the name, duration, descriptions, price and ordering fields.",
  missing: "This package could not be found.",
  conflict: "Another edit was saved first. Copy any unsaved changes before reloading.",
  unavailable: "The save could not be confirmed. Reload the package before retrying.",
};

export async function savePackage(id: string, form: FormData): Promise<{ message: string; version?: number }> {
  const access = await getStaffAccess();
  const result = await submitPackageEdit(access, (await headers()).get("origin"), id, form);
  if (result.status !== "saved") return { message: errors[result.status] };
  revalidatePath("/admin/packages");
  revalidatePath(`/admin/packages/${encodeURIComponent(id)}`);
  return { message: "Package saved.", version: result.version };
}
