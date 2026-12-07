import { phoneChallengeCookie } from "@/lib/admin/phone-tokens";
import { publicDestination } from "@/lib/admin/leave";
import { NextResponse, type NextRequest } from "next/server";
import { ownerConfig } from "@/lib/admin/owner-config";

export async function POST(request: NextRequest) {
  const config = ownerConfig();

  if (!config) {
    return new Response(null, { status: 503 });
  }

  if (request.headers.get("origin") !== config.origin) {
    return new Response(null, { status: 403 });
  }

  const form = request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")
    ? await request.formData().catch(() => null)
    : null;
  const next = publicDestination(form?.get("next")) ?? "/admin/login";
  const response = NextResponse.redirect(
    new URL(next, config.origin),
    { status: 303 },
  );

  response.cookies.set("__Host-owner-session", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  response.cookies.set(phoneChallengeCookie, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });

  response.headers.set("Cache-Control", "no-store");

  return response;
}