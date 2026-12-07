"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { blogWritesEnabled, createBlogPost, deleteBlogPost, updateBlogPost } from "@/lib/admin/content";
import { uploadEditorialImage } from "@/lib/admin/editorial-image";
import { getStaffAccess } from "@/lib/admin/auth";

function invalidateArticles() {
  revalidatePath("/blog");
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

async function saveArticle(formData: FormData, editing: boolean) {
  if ((await getStaffAccess()).status !== "authorized") return "Owner sign-in is required.";
  if (!blogWritesEnabled()) return "Blog publishing is disabled in this deployment.";
  const id = formData.get("id");
  if (editing && (typeof id !== "string" || !id)) return "Article ID is required.";
  let upload: Awaited<ReturnType<typeof uploadEditorialImage>> = null;
  try {
    upload = await uploadEditorialImage(formData.get("photo"));
    if (upload) formData.set("coverImage", upload.url);
    if (editing && typeof id === "string") await updateBlogPost(id, formData);
    else await createBlogPost(formData);
  } catch (error) {
    if (upload) await upload.discard().catch(console.error);
    if (error instanceof Error && !("code" in error)) return error.message;
    console.error("Could not save article", error);
    return "The article could not be saved. Check that its URL is unique.";
  }
  invalidateArticles();
  redirect(editing ? "/admin/blogs?notice=updated" : "/admin/blogs?notice=created");
}

export async function createBlog(_message: string, formData: FormData) {
  return saveArticle(formData, false);
}

export async function updateBlog(_message: string, formData: FormData) {
  return saveArticle(formData, true);
}

export async function removeBlog(formData: FormData) {
  const id = formData.get("id");
  if (typeof id !== "string" || !id) throw new Error("Article ID is required.");
  await deleteBlogPost(id);
  invalidateArticles();
  redirect("/admin/blogs?notice=deleted");
}
