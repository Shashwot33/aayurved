import { publicDestination } from "@/lib/admin/leave";
import { NextResponse, type NextRequest } from "next/server";
import { getOwnerAccess } from "@/lib/admin/owner-auth";
import { ownerSmsEnabled } from "@/lib/admin/owner-sms";
import { contentSecurityPolicy } from "@/lib/security-headers";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
  "X-Frame-Options": "DENY",
};

function blocked(status: number) {
  return new Response(null, { status, headers: privateHeaders });
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(nonce, process.env.NODE_ENV === "development", process.env.STORAGE_PUBLIC_BASE_URL);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", csp);
  requestHeaders.set("x-nonce", nonce);
  function forward(headers?: Record<string, string>) {
    return NextResponse.next({
      request: { headers: requestHeaders },
      headers: { ...headers, "Content-Security-Policy": csp },
    });
  }

  if (!path.startsWith("/uploads/reviews") && publicDestination(path)) {
    if (request.method === "GET" && request.headers.get("sec-fetch-mode") === "navigate" &&
        request.cookies.has("__Host-owner-session") && (await getOwnerAccess(request)).status === "authorized") {
      const confirmation = new URL("/admin/leave", request.url);
      confirmation.searchParams.set("next", path + request.nextUrl.search);
      return NextResponse.redirect(confirmation, { headers: { "Cache-Control": "private, no-store" } });
    }
    return forward();
  }

  if (path.startsWith("/uploads/reviews")) return blocked(404);

  if (path.startsWith("/auth/")) return blocked(404);

  if (path.startsWith("/api/admin/")) {
    if (request.method !== "POST") return blocked(405);
    const access = await getOwnerAccess(request);
    if (access.status !== "authorized") return blocked(404);
    if (request.headers.get("origin") !== access.origin) return blocked(403);
    return forward(privateHeaders);
  }

  if (path === "/admin/login/phone" && !ownerSmsEnabled()) return blocked(404);

  if (path === "/admin/login/google" || path === "/admin/login/google/callback") {
    return request.method === "GET" ? forward({ ...privateHeaders, "Referrer-Policy": "no-referrer" }) : blocked(405);
  }

  if (path === "/admin/login" || path === "/admin/login/phone") {
    if (request.method !== "GET" && request.method !== "POST") {
      return blocked(405);
    }
    return forward(privateHeaders);
  }

  if (path === "/admin/logout") {
    if (request.method !== "POST") return blocked(405);
    return forward({ "Cache-Control": "no-store" });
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

    return forward(privateHeaders);
  }

  return forward();
}

// The streaming upload route checks its own session and origin without proxy body buffering.
export const config = {
  matcher: ["/auth/:path*", "/admin/:path*", "/api/admin/((?!upload$).*)", "/uploads/reviews/:path*", "/", "/about", "/membership", "/contact", "/credentials", "/reviews", "/blog/:path*", "/services/:path*"],
};
