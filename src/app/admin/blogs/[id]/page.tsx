import { notFound } from "next/navigation";
import Link from "next/link";
import { getStaffAccess } from "@/lib/admin/auth";
import { blogWritesEnabled, findAdminBlogPost } from "@/lib/admin/content";
import StaffShell from "../../StaffShell";
import BlogEditor from "@/components/admin/BlogEditor";
import { updateBlog } from "../actions";

type Props = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic";

export default async function EditBlogPage({ params }: Props) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") {
    return <p>Sign in with an authorized clinic account to continue. <Link href="/admin/login">Sign in</Link></p>;
  }
  const { id } = await params;
  const post = await findAdminBlogPost(id);
  if (!post) notFound();
  if (!blogWritesEnabled()) {
    return <StaffShell name={access.name}><p role="alert">Editorial changes are disabled until content storage is configured.</p></StaffShell>;
  }

  return (
    <StaffShell name={access.name}>
      <Link href="/admin/blogs" className="text-sm font-semibold text-primary underline decoration-accent underline-offset-4">Back to blogs</Link>
      <h1 className="mt-5 font-heading text-4xl text-primary">Edit article</h1>
      <p className="mt-2 text-sm text-muted">Draft and published articles use the same validated Markdown renderer.</p>
      <BlogEditor post={post} action={updateBlog} />
    </StaffShell>
  );
}
