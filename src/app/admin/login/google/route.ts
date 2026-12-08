import { NextResponse, type NextRequest } from "next/server";
import { adminGoogleConfig, googleChallengeCookie, googleChallengeOptions, startGoogleAuthorization } from "@/lib/admin/google-login";

export async function GET(request: NextRequest) {
  const config = adminGoogleConfig();
  if (!config || request.nextUrl.origin !== config.owner.origin) {
    return NextResponse.redirect(new URL("/admin/login?error=google", request.url), 303);
  }
  const { url, challenge } = await startGoogleAuthorization(config);
  const response = NextResponse.redirect(url, 303);
  response.cookies.set(googleChallengeCookie, challenge, googleChallengeOptions);
  return response;
}
