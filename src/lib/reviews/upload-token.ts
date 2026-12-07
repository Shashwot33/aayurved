import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { ownerConfig } from "@/lib/admin/owner-config";
import { validateUpload } from "@/lib/storage/media";
import type { UploadSpec } from "@/lib/storage/types";

type Grant = UploadSpec & { key: string; reviewId: string };

function signingKey() {
  const config = ownerConfig();
  if (!config) throw new Error("Owner login is not configured.");
  return Buffer.from(config.sessionSecret, "hex");
}

export async function signUpload(grant: Grant) {
  return new SignJWT(grant).setProtectedHeader({ alg: "HS256" })
    .setAudience("kanchan-review-upload").setExpirationTime("2h").sign(signingKey());
}

export async function readUpload(token: string) {
  try {
    const { payload } = await jwtVerify(token, signingKey(), {
      audience: "kanchan-review-upload", algorithms: ["HS256"],
    });
    const grant = payload as unknown as Grant;
    validateUpload(grant);
    return grant;
  } catch {
    throw new Error("The upload authorization is invalid or expired. Select the file again.");
  }
}
