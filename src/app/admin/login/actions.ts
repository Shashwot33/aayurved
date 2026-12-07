"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ownerConfig } from "@/lib/admin/owner-config";
import { verifyOwnerCredentials } from "@/lib/admin/owner-credentials";
import { ownerLoginLimiter } from "@/lib/admin/login-limit";
import { createOwnerSession } from "@/lib/admin/session";

export async function loginOwner(formData: FormData): Promise<void> {
  const config = ownerConfig();
  if (!config) {
    throw new Error("Owner login is not configured.");
  }

  const requestHeaders = await headers();
  if (requestHeaders.get("origin") !== config.origin) {
    redirect("/admin/login?error=origin");
  }

  const username = formData.get("username") ?? formData.get("email");
  const password = formData.get("password");

  // Temporary single-server protection; replace before commercial deployment.
  const key = "owner-login";

  if (!ownerLoginLimiter.check(key)) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    redirect("/admin/login?error=limited");
  }

  ownerLoginLimiter.fail(key);
  const valid = await verifyOwnerCredentials(config, username, password);

  if (!valid) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    redirect("/admin/login?error=invalid");
  }

  const token = await createOwnerSession(config.sessionSecret);
  const cookieStore = await cookies();

  cookieStore.set("__Host-owner-session", token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 3600,
  });

  ownerLoginLimiter.clear(key);
  redirect("/admin");
}
