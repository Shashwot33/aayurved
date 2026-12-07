import { getStaffAccess } from "@/lib/admin/auth";
import { publishedBlogPosts } from "@/lib/content";
import { publishedOfferings } from "@/lib/db/offerings";
import { readFile } from "node:fs/promises";
import { editorialImagePath } from "@/lib/admin/editorial-image";

const mime = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export async function GET(_request: Request, { params }: RouteContext<"/editorial-media/[key]">) {
  const { key } = await params;
  const path = editorialImagePath(key);
  if (!path) return new Response(null, { status: 404 });
  try {
    if ((await getStaffAccess()).status !== "authorized") {
      const url = "/editorial-media/" + key;
      const [blogs, offerings] = await Promise.allSettled([publishedBlogPosts(), publishedOfferings()]);
      const published = (blogs.status === "fulfilled" && blogs.value.some((post) => post.coverImage === url)) ||
        (offerings.status === "fulfilled" && offerings.value.some((offering) => offering.image === url));
      if (!published) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
    }
    const body = await readFile(path);
    const type = key.split(".").at(-1) as keyof typeof mime;
    return new Response(new Uint8Array(body), { headers: {
      "Content-Type": mime[type], "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
