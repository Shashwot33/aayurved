import Link from "next/link";
import { notFound } from "next/navigation";
import { auditCursor, listCatalogHistory } from "@/lib/admin/audit";
import { getStaffAccess } from "@/lib/admin/auth";
import { formatCatalogPrice } from "@/lib/db/price";
import StaffShell from "../StaffShell";
import { recentAuthEvents } from "@/lib/admin/session-store";

export const dynamic = "force-dynamic";

const fields = [
  ["name", "Name"],
  ["description", "Description"],
  ["priceMinor", "Own price"],
  ["displayOrder", "Catalog order"],
  ["published", "Publication"],
  ["duration", "Duration"],
  ["homeDescription", "Homepage description"],
  ["catalogDescription", "Catalog description"],
  ["summary", "Detail description"],
] as const;

const operations = { update: "Updated", publish: "Published", unpublish: "Unpublished" } as const;

function display(key: (typeof fields)[number][0], value: string | number | boolean | null) {
  if (value === null) return "None";
  if (key === "priceMinor" && typeof value === "number") return formatCatalogPrice(value);
  if (key === "published") return value === true ? "Published" : "Unpublished";
  return String(value);
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ before?: string | string[] }> }) {
  const access = await getStaffAccess();
  if (access.status !== "authorized") notFound();
  const { before } = await searchParams;
  const cursor = auditCursor(before);
  if (before !== undefined && !cursor) notFound();

  const [history, authEvents] = await Promise.all([
    listCatalogHistory(access, cursor ?? undefined).catch(() => null),
    access.subject === "owner" && !cursor ? recentAuthEvents().catch(() => null) : Promise.resolve(null),
  ]);
  return (
    <StaffShell name={access.name}>
      <h1 className="text-4xl">Audit history</h1>
      {authEvents && <section className="mt-5 rounded-lg border border-border bg-surface p-4" aria-labelledby="auth-audit-heading">
        <h2 id="auth-audit-heading" className="text-2xl">Sign-in activity</h2>
        {authEvents.length ? <ul className="mt-3 space-y-2 text-sm">
          {authEvents.map(({ id, event, recorded_at }) => <li key={id}>
            {event} · <time dateTime={recorded_at.toISOString()}>{recorded_at.toISOString().slice(0, 19).replace("T", " ")} UTC</time>
          </li>)}
        </ul> : <p className="mt-2 text-sm text-muted">No sign-in activity recorded.</p>}
      </section>}
      <p className="mt-3 text-muted">Recorded therapy and package changes, newest event IDs first. Times are in UTC.</p>
      {!history && <p role="alert" className="mt-5">Audit history is temporarily unavailable.</p>}
      {history && history.events.length === 0 && <p className="mt-5 text-muted">No audit events on this page.</p>}
      {history && history.events.length > 0 && (
        <ol className="mt-6 space-y-4">
          {history.events.map((event) => {
            const changes = fields.filter(([key]) => event.previous_values[key] !== event.new_values[key]);
            const timestamp = event.recorded_at.toISOString();
            return (
              <li key={event.id} className="rounded-lg border border-border bg-surface p-4 sm:p-6">
                <h2 className="break-words text-2xl">{operations[event.operation]} {event.package_id ? "package" : "therapy"} {event.package_id ?? event.therapy_id}</h2>
                <p className="mt-1 break-words text-sm text-muted">
                  Staff {event.actor_subject} · <time dateTime={timestamp}>{timestamp.slice(0, 19).replace("T", " ")} UTC</time>
                </p>
                {changes.length === 0 ? <p className="mt-3 text-sm">No display fields changed.</p> : (
                  <dl className="mt-4 space-y-3">
                    {changes.map(([key, label]) => (
                      <div key={key} className="rounded-md border border-border p-3">
                        <dt className="font-semibold text-primary">{label}</dt>
                        <dd className="mt-1 grid gap-2 text-sm sm:grid-cols-2">
                          <div className="min-w-0">
                            <span className="block font-semibold">Before</span>
                            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{display(key, event.previous_values[key])}</p>
                          </div>
                          <div className="min-w-0">
                            <span className="block font-semibold">After</span>
                            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{display(key, event.new_values[key])}</p>
                          </div>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {(cursor || history?.next) && (
        <nav aria-label="Audit history pages" className="mt-5 flex flex-wrap gap-5">
          {cursor && <Link href="/admin/audit" className="inline-flex min-h-11 items-center underline">Newest events</Link>}
          {history?.next && <Link href={`/admin/audit?before=${history.next}`} className="inline-flex min-h-11 items-center underline">Older events</Link>}
        </nav>
      )}
    </StaffShell>
  );
}
