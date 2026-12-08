import "server-only";

import { ownerEmailOtpEnabled } from "./email-login.ts";
import { ownerLoginOtp } from "./owner-accounts.ts";

export async function loginVerification() {
  if (ownerEmailOtpEnabled()) {
    const recipient = process.env.ADMIN_EMAIL_OTP_TO?.trim().toLowerCase();
    if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      throw new Error("Configure the admin verification inbox.");
    }
    return { channel: "email" as const, recipient, revision: "email:" + recipient };
  }
  const sms = await ownerLoginOtp();
  return sms ? { channel: "sms" as const, recipient: sms.phone, revision: sms.revision } : null;
}
