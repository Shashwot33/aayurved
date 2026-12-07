import { getStaffAccess } from "@/lib/admin/auth";
import { reviewRepo } from "@/lib/db";
import { storage } from "@/lib/storage";

export async function GET(request: Request, { params }: RouteContext<"/review-media/[key]">) {
  const { key: id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 404 });
  try {
    const row = await reviewRepo.getById(id);
    const kind = new URL(request.url).searchParams.get("kind");
    const key = kind === "poster" ? row?.posterStorageKey : row?.videoStorageKey;
    if (key && storage.serve && ((row?.isPublished && row.consentConfirmed) ||
        (await getStaffAccess()).status === "authorized")) {
      return await storage.serve(key, request.headers.get("range"));
    }
  } catch {
    // Missing or unavailable review media.
  }
  return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}
