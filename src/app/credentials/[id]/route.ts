import { readCredential } from "@/lib/db/credentials";

export async function GET(_request: Request, { params }: RouteContext<"/credentials/[id]">) {
  const { id } = await params;
  try {
    const credential = await readCredential(id);
    if (!credential) return new Response(null, { status: 404 });
    const extensions: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    const extension = extensions[credential.content_type];
    if (!extension) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(credential.document), {
      headers: {
        "Content-Type": credential.content_type,
        "Content-Disposition": `${extension === "pdf" ? "attachment" : "inline"}; filename="clinic-certificate.${extension}"`,
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
