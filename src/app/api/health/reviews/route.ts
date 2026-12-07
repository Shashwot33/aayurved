import { getStaffAccess } from "@/lib/admin/auth";
import { reviewHealth } from "@/lib/reviews/server";

export async function GET() {
  const access = await getStaffAccess();
  if (access.status !== "authorized") return new Response(null, { status: 404 });
  const status = await reviewHealth();
  return Response.json(status, {
    status: status.database.ready && status.storage.ready ? 200 : 503,
    headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
