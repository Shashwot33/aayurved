import { publicDestination } from "@/lib/admin/leave";
import { NextResponse, type NextRequest } from "next/server";
import { getOwnerAccess } from "@/lib/admin/owner-auth";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "same-origin",
};

function blocked(status: number) {
  return new Response(null, { status, headers: privateHeaders });
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (!path.startsWith("/uploads/reviews") && publicDestination(path)) {
    if (request.method === "GET" && request.headers.get("sec-fetch-mode") === "navigate" &&
        request.cookies.has("__Host-owner-session") && (await getOwnerAccess(request)).status === "authorized") {
      const confirmation = new URL("/admin/leave", request.url);
      confirmation.searchParams.set("next", path + request.nextUrl.search);
      return NextResponse.redirect(confirmation, { headers: { "Cache-Control": "private, no-store" } });
    }
    return NextResponse.next();
  }

  if (path.startsWith("/uploads/reviews")) return blocked(404);

  if (path.startsWith("/auth/")) return blocked(404);

  if (path.startsWith("/api/admin/")) {
    if (request.method !== "POST") return blocked(405);
    const access = await getOwnerAccess(request);
    if (access.status !== "authorized") return blocked(404);
    if (request.headers.get("origin") !== access.origin) return blocked(403);
    return NextResponse.next({ headers: privateHeaders });
  }

  if (path === "/admin/login" || path === "/admin/login/phone") {
    if (request.method !== "GET" && request.method !== "POST") {
      return blocked(405);
    }
    return NextResponse.next({ headers: privateHeaders });
  }

  if (path === "/admin/logout") {
    if (request.method !== "POST") return blocked(405);
    return NextResponse.next({
      headers: { "Cache-Control": "no-store" },
    });
  }

  if (path === "/admin" || path.startsWith("/admin/")) {
    const access = await getOwnerAccess(request);
    if (access.status !== "authorized") {
      if (request.method === "GET") {
        return NextResponse.redirect(new URL("/admin/login", request.url), {
          headers: privateHeaders,
        });
      }
      return blocked(404);
    }
    if (path === "/admin/accounts" && access.subject !== "owner") return blocked(404);
    if (request.method === "POST" && request.headers.get("origin") !== access.origin) return blocked(403);

    return NextResponse.next({ headers: privateHeaders });
  }

  return blocked(404);
}

// The streaming upload route checks its own session and origin without proxy body buffering.
export const config = {
  matcher: ["/auth/:path*", "/admin/:path*", "/api/admin/((?!upload$).*)", "/uploads/reviews/:path*", "/", "/about", "/membership", "/contact", "/reviews", "/blog/:path*", "/services/:path*"],
};