import Link from "next/link";
import { ownerSmsConfigured } from "@/lib/admin/owner-sms";
import { ownerAccountsConfigured } from "@/lib/admin/owner-accounts";
import { startPhoneLogin, finishPhoneLogin } from "./actions";
import { inputClass, primaryClass } from "../../reviews/styles";
import Turnstile from "../Turnstile";
import { cookies } from "next/headers";
import { ownerConfig } from "@/lib/admin/owner-config";
import { phoneChallengeCookie, readPhoneChallenge } from "@/lib/admin/phone-tokens";

const messages: Record<string, string> = {
  setup: "SMS sign-in needs to be configured by the superadmin.",
  request: "Could not send a code. Check your invitation and mobile number.",
  limited: "Too many attempts. Try again in 15 minutes.",
  expired: "Your verification expired. Request a new code.",
  code: "The code could not be verified. Try again or request a new code.",
};

export default async function PhoneLogin({ searchParams }: { searchParams: Promise<{ error?: string; step?: string }> }) {
  const { error, step } = await searchParams;
  const verifying = step === "verify";
  const message = error && Object.hasOwn(messages, error) ? messages[error] : messages.request;
  const enabled = ownerSmsConfigured() && ownerAccountsConfigured();
  const config = ownerConfig();
  const challenge = verifying && config
    ? await readPhoneChallenge(config.sessionSecret, (await cookies()).get(phoneChallengeCookie)?.value) : null;
  return (
    <section className="mx-auto max-w-md space-y-5 rounded-xl border border-border bg-surface p-6 sm:p-8">
      <h1 className="font-heading text-4xl text-primary">{verifying ? "Verify your mobile" : "Owner mobile sign-in"}</h1>
      <p className="text-sm text-muted">{verifying ? "Enter the code sent to your invited mobile number." : "Use the mobile number approved by your superadmin."}</p>
      {(error || !enabled) && <p role="alert" className="text-sm font-semibold">{!enabled ? messages.setup : message}</p>}
      {enabled && (verifying ? <form action={finishPhoneLogin} className="grid gap-4">
        {challenge?.name && <label className="flex gap-2 text-sm">
          <input type="checkbox" name="confirm-name" required /> Confirm the account name {challenge.name}
        </label>}
        <label className="grid gap-1 text-sm font-semibold">SMS code
          <input name="code" className={inputClass} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4,10}" required />
        </label>
        <button className={primaryClass}>Verify and sign in</button>
        <Link href="/admin/login/phone" className="text-sm text-primary underline">Request another code</Link>
      </form> : <form action={startPhoneLogin} className="grid gap-4">
        <label className="grid gap-1 text-sm font-semibold">Name (first registration)
          <input name="name" className={inputClass} autoComplete="name" maxLength={80} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Mobile number
          <input name="phone" className={inputClass} type="tel" autoComplete="tel" placeholder="+977" maxLength={32} required />
        </label>
        <Turnstile action="admin-sms" />
        <button className={primaryClass}>Send SMS code</button>
      </form>)}
      <Link href="/admin/login" className="inline-block text-sm text-primary underline">Superadmin sign-in</Link>
    </section>
  );
}
