import { blogWritesEnabled } from "@/lib/admin/content";
import Link from "next/link";
import { getStaffAccess } from "@/lib/admin/auth";
import StaffShell from "../../StaffShell";
import BlogEditor from "@/components/admin/BlogEditor";
import { createBlog } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewBlogPage() {
  const access = await getStaffAccess();
  if (access.status !== "authorized") {
    return <p>Sign in with an authorized clinic account to continue. <Link href="/admin/login">Sign in</Link></p>;
  }
  if (!blogWritesEnabled()) {
    return <StaffShell name={access.name}><p role="alert">Editorial changes are disabled until content storage is configured.</p></StaffShell>;
  }
  return (
    <StaffShell name={access.name}>
      <Link href="/admin/blogs" className="text-sm font-semibold text-primary underline decoration-accent underline-offset-4">Back to blogs</Link>
      <h1 className="mt-5 font-heading text-4xl text-primary">Create article</h1>
      <BlogEditor post={null} action={createBlog} />
    </StaffShell>
  );
}
