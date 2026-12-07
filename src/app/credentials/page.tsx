import Link from "next/link";
import { ArrowUpRight, FileBadge } from "lucide-react";
import { listCredentials } from "@/lib/db/credentials";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata("/credentials", "Our credentials", "Clinic registration certificates and official documentation from Kanchan Ayurvedic Upachar Kendra.");

export default async function CredentialsPage() {
  const credentials = await listCredentials().catch(() => null);
  return (
    <section className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
      <h1 className="font-heading text-5xl text-primary">Our credentials</h1>
      {credentials === null && <p className="mt-5 text-muted">Certificate records are temporarily unavailable.</p>}
      {credentials && (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {!credentials.some(({ title }) => /\bPAN\b/i.test(title)) && (
            <li className="rounded-xl border border-border bg-surface p-5">
              <FileBadge className="mb-3 size-6 text-accent-strong" aria-hidden="true" />
              <h2 className="font-heading text-3xl text-primary">PAN Certificate</h2>
              <p className="mt-2 text-sm text-muted">Certificate has not been published yet.</p>
            </li>
          )}
          {credentials.map(({ id, title, content_type }) => (
            <li key={id}>
              <Link href={`/credentials/${id}`} prefetch={false} target="_blank" rel="noopener noreferrer" className="flex h-full items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5 text-primary hover:border-accent">
                <span>
                  <span className="block font-heading text-3xl">{title}</span>
                  <span className="mt-1 block text-sm text-muted">{content_type === "application/pdf" ? "Download PDF" : "View certificate"}</span>
                </span>
                <ArrowUpRight className="size-5 shrink-0 text-accent-strong" aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
