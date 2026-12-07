import Link from "next/link";
import { publicDestination } from "@/lib/admin/leave";

export default async function LeaveAdmin({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = publicDestination((await searchParams).next) ?? "/";
  return (
    <section className="mx-auto max-w-lg rounded-lg border border-border bg-surface p-6 sm:p-8">
      <h1 className="font-heading text-4xl text-primary">Sign out before leaving?</h1>
      <p className="mt-3 text-muted">Save any unfinished work before opening the public website.</p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <form method="post" action="/admin/logout">
          <input type="hidden" name="next" value={next} />
          <button className="min-h-11 rounded-full bg-primary px-5 font-semibold text-primary-foreground">Sign out and continue</button>
        </form>
        <Link href="/admin" className="min-h-11 content-center px-4 text-sm font-semibold text-primary underline">Stay in admin</Link>
      </div>
    </section>
  );
}
