import type { Metadata } from "next";
import { ownerConfig } from "@/lib/admin/owner-config";
import { loginOwner } from "./actions";
import Turnstile from "./Turnstile";

export const metadata: Metadata = {
  title: "Superadmin Login | Kanchan Clinic",
  robots: { index: false, follow: false },
};

export default async function OwnerLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const configuration = ownerConfig();
  return (
    <main className="mx-auto max-w-md">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-10">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Kanchan Ayurvedic Upachar Kendra
          </p>
          <h1 className="mt-3 text-3xl font-semibold">
            Superadmin Login
          </h1>
          <p className="mt-3 text-sm text-muted">
            Sign in to manage your clinic website.
          </p>
        </div>

        <form action={loginOwner} className="grid gap-5">
          {!configuration && <p role="status" className="text-sm text-muted">Set the owner credentials in the server environment to enable sign-in.</p>}
          {error === "origin" && configuration && <p role="alert">Open <a className="underline" href={configuration.origin + "/admin/login"}>the configured sign-in address</a> and try again.</p>}
          {error && error !== "origin" && <p role="alert">{error === "unavailable" ? "Sign-in is temporarily unavailable." : "Sign-in failed. Check your credentials."}</p>}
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
        </form>

        <p className="mt-4 text-center text-xs text-muted">
          Recovery access for the superadmin.
        </p>
      </div>
    </main>
  );
}
