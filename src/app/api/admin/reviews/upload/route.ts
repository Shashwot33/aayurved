import { getStaffAccess } from "@/lib/admin/auth";

export async function POST(request: Request) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") return new Response(null, { status: 404 });
  if (request.headers.get("origin") !== access.origin || !request.headers.has("x-review-upload")) {
    return new Response(null, { status: 403 });
  }
  return new Response("Use the current review upload form.", { status: 410 });
}
