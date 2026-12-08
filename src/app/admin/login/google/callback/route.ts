import { NextResponse, type NextRequest } from "next/server";
import { adminGoogleConfig, googleChallengeCookie, googleChallengeOptions, verifyGoogleAuthorization } from "@/lib/admin/google-login";
import { adminRateLimiter } from "@/lib/admin/rate-limiter";
import { sessionCookie, sessionCookieOptions } from "@/lib/admin/session-record";
import { issueSession, recordAuthEvent, revokeSessions } from "@/lib/admin/session-store";
import { limitKey, trustedClientIp } from "@/lib/admin/sign-in-protection";

export async function GET(request: NextRequest) {
  const config = adminGoogleConfig();
  const result = (path: string) => {
    const response = NextResponse.redirect(new URL(path, config?.owner.origin ?? request.nextUrl.origin), 303);
    response.cookies.set(googleChallengeCookie, "", { ...googleChallengeOptions, maxAge: 0 });
    return response;
  };
  const failed = () => result("/admin/login?error=google");
  if (!config || request.nextUrl.origin !== config.owner.origin) return failed();

  const cookie = request.cookies.get(googleChallengeCookie)?.value;
  const state = request.nextUrl.searchParams.get("state");
  const code = request.nextUrl.searchParams.get("code");
  const ip = trustedClientIp(request.headers);
  if (!cookie || !state || !/^[\w-]{43}$/.test(state) || !code || code.length > 2048 || !ip) return failed();

  const auditIp = limitKey(config.owner.sessionSecret, "audit-ip", ip);
  try {
    const count = await adminRateLimiter().record(limitKey(config.owner.sessionSecret, "google-callback", ip), 15 * 60 * 1000);
    if (count > 10 || !await verifyGoogleAuthorization(config, cookie, state, code)) {
      await recordAuthEvent("login failed", null, auditIp);
      return failed();
    }
    await revokeSessions({ token: request.cookies.get(sessionCookie)?.value });
    const token = await issueSession(config.owner, request.headers.get("user-agent") ?? "", null);
    const response = result("/admin");
    response.cookies.set(sessionCookie, token, sessionCookieOptions);
    await recordAuthEvent("login succeeded", null, auditIp);
    return response;
  } catch {
    return failed();
  }
}
