import type { Metadata } from "next";
import Link from "next/link";
import { ownerConfig } from "@/lib/admin/owner-config";
import { loginOwner, verifyLoginWhatsApp } from "./actions";
import Turnstile from "./Turnstile";

export const metadata: Metadata = {
  title: "Login | Kanchan Clinic",
  robots: { index: false, follow: false },
};

export default async function OwnerLoginPage({ searchParams }: { searchParams: Promise<{ error?: string; step?: string; updated?: string }> }) {
  const { error, step, updated } = await searchParams;
  const configuration = ownerConfig();
  return (
    <main className="mx-auto max-w-md">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-10">
        <h1 className="mb-8 text-center text-3xl font-semibold">Login</h1>
        {updated === "whatsapp" && <p role="status" className="mb-5 text-sm">WhatsApp number updated. Sign in again to continue.</p>}

        {step === "whatsapp" ? <form action={verifyLoginWhatsApp} className="grid gap-5">
          <p>Enter the verification code sent to your WhatsApp.</p>
          {error === "code" && <p role="alert">That code could not be verified. Check it and try again.</p>}
          <label className="grid gap-2 text-sm font-semibold">WhatsApp code
            <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{4,10}" required
              className="min-h-12 w-full rounded-lg border border-border bg-background px-4 text-foreground" />
          </label>
          <button className="min-h-12 rounded-full bg-primary px-6 font-semibold text-background">Verify and sign in</button>
          <Link href="/admin/login" className="text-sm underline">Start again</Link>
        </form> : <form action={loginOwner} className="grid gap-5">
          {error === "origin" && configuration && <p role="alert">Open <a className="underline" href={configuration.origin + "/admin/login"}>the configured sign-in address</a> and try again.</p>}
          {(error === "unavailable" || error === "whatsapp") && <p role="alert">Sign-in is temporarily unavailable. Try again later.</p>}
          {error === "expired" && <p role="alert">Start again to request a new WhatsApp code.</p>}
          {error === "invalid" && <p role="alert">Sign-in failed. Check your credentials.</p>}
          <label className="grid gap-2 text-sm font-semibold">
            Username
            <input
              type="text"
              name="username"
              autoComplete="username"
              required
              maxLength={254}
              className="min-h-12 w-full rounded-lg border border-border bg-background px-4 text-foreground"
              placeholder="Enter your username"
            />
          </label>

          <label className="grid gap-2 text-sm font-semibold">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              className="min-h-12 w-full rounded-lg border border-border bg-background px-4 text-foreground"
              placeholder="Enter your password"
            />
          </label>

          {error === "challenge" && <Turnstile action="admin-password" />}
          <button
            type="submit"
            disabled={!configuration}
            className="min-h-12 rounded-full bg-primary px-6 font-semibold text-background hover:opacity-90 disabled:opacity-50"
          >
            Sign In
          </button>
        </form>}

        <p className="mt-4 text-center text-xs text-muted">
          Recovery access for the superadmin.
        </p>
      </div>
    </main>
  );
}
