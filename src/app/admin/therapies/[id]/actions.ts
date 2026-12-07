"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getStaffAccess } from "@/lib/admin/auth";
import { parseTherapyEdit, submitTherapyEdit, type EditResult } from "@/lib/admin/therapies";

const errors: Record<Exclude<EditResult, "saved">, string> = {
  denied: "Staff authorization is required. Sign in again and reload this page.",
  disabled: "Editing is disabled for this deployment.",
  invalid: "Check the name, description, price and ordering fields.",
  linked_price: "This therapy uses a package price.",
  missing: "This therapy could not be found.",
  conflict: "Another edit was saved first. Copy any unsaved changes before reloading.",
  unavailable: "The save could not be confirmed. Reload the therapy before retrying.",
};

export async function saveTherapy(id: string, form: FormData): Promise<{ message: string; version?: number }> {
  const access = await getStaffAccess();
  const origin = (await headers()).get("origin");
  const result = await submitTherapyEdit(access, origin, id, form);
  if (result !== "saved") return { message: errors[result] };

  // The transaction accepted this version and incremented it exactly once.
  const edit = parseTherapyEdit(form)!;
  revalidatePath("/admin");
  revalidatePath(`/admin/therapies/${encodeURIComponent(id)}`);
  return { message: "Therapy saved.", version: edit.version + 1 };
}
