"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStaffAccess } from "@/lib/admin/auth";
import { uploadEditorialImage } from "@/lib/admin/editorial-image";
import { adminOfferings, offeringsWritable, persistOffering, removeEditorialPackage } from "@/lib/db/offerings";
import { therapies } from "@/data/therapies";
import { packages } from "@/data/packages";

const route = z.object({
  kind: z.enum(["therapy", "package"]),
  slug: z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});
const fields = z.object({
  name: z.string().trim().min(2).max(150),
  category: z.string().trim().max(100),
  duration: z.string().trim().max(100),
  summary: z.string().trim().min(5).max(320),
  description: z.string().trim().min(5).max(8000),
  packageType: z.enum(["Package", "Combination"]),
});

export async function saveOffering(editId: { kind: string; slug: string } | null, _state: string, form: FormData) {
  if ((await getStaffAccess()).status !== "authorized") return "Owner sign-in is required.";
  if (!offeringsWritable()) return "Catalog publishing is disabled in this deployment.";
  const parsed = fields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Check the name, summary, description and other fields.";
  const values = parsed.data;
  const slug = values.name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const identity = route.safeParse(editId ?? { kind: form.get("kind"), slug });
  if (!identity.success) return "Use a service or package name that forms a valid URL.";
  const { kind } = identity.data;
  const reserved = kind === "therapy" ? therapies : packages;
  if (reserved.some((item) => item.slug === identity.data.slug)) {
    return "That URL belongs to an existing catalog item. Choose a different name.";
  }
  let upload: Awaited<ReturnType<typeof uploadEditorialImage>> = null;
  try {
    const current = editId ? (await adminOfferings()).find((item) => item.kind === kind && item.slug === identity.data.slug) : null;
    if (editId && !current) return "Offering could not be found.";
    upload = await uploadEditorialImage(form.get("photo"));
    await persistOffering({
      ...identity.data, ...values, category: values.category || (kind === "therapy" ? "New therapies" : "Treatment packages"),
      image: upload?.url ?? current?.image ?? null, published: form.has("published"),
    }, Boolean(editId));
  } catch (error) {
    if (upload) await upload.discard().catch(console.error);
    if (error instanceof Error && !("code" in error)) return error.message;
    console.error("Could not save catalog offering", error);
    return "Could not save the offering.";
  }
  const listing = kind === "therapy" ? "/services/therapies" : "/services/packages";
  revalidatePath(listing);
  revalidatePath(listing + "/" + identity.data.slug);
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/offerings");
  return form.has("published") ? "Offering published." : "Draft saved.";
}

export async function deletePackageListing(form: FormData) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") redirect("/admin/login");
  if ((await headers()).get("origin") !== access.origin || !offeringsWritable()) {
    redirect("/admin/offerings?notice=delete-error");
  }

  const slug = route.shape.slug.safeParse(form.get("slug"));
  if (!slug.success) redirect("/admin/offerings?notice=delete-error");

  const removed = await removeEditorialPackage(slug.data).catch((error) => {
    console.error("Could not delete package listing", error);
    return null;
  });
  if (removed === null) redirect("/admin/offerings?notice=delete-error");
  if (!removed) redirect("/admin/offerings?notice=missing");

  revalidatePath("/");
  revalidatePath("/services/packages");
  revalidatePath("/services/packages/" + slug.data);
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/offerings");
  redirect("/admin/offerings?notice=deleted");
}
