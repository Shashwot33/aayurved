import { getStaffAccess } from "@/lib/admin/auth";
import { reviewStorageProvider, storage } from "@/lib/storage";
import { readUpload } from "@/lib/reviews/upload-token";
import { requireReviewWrites } from "@/lib/reviews/server";

export async function POST(request: Request) {
  const access = await getStaffAccess();
  if (access.status !== "authorized" || reviewStorageProvider !== "local") {
    return new Response(null, { status: 404 });
  }
  const token = request.headers.get("x-review-upload");
  if (!token || request.headers.get("origin") !== access.origin) {
    return new Response("Invalid upload request.", { status: 403 });
  }
  try {
    requireReviewWrites();
    const grant = await readUpload(token);
    if (!request.body || Number(request.headers.get("content-length")) !== grant.size ||
        request.headers.get("content-type") !== grant.contentType) {
      throw new Error("Upload size or type does not match the selected file.");
    }
    await storage.put?.({ ...grant, body: request.body, size: grant.size });
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof Error && !("code" in error)) {
      return new Response(error.message, { status: 400 });
    }
    console.error("Review upload failed", error);
    return new Response("Could not store the upload.", { status: 500 });
  }
}
