"use client";

import type { AdminPackage } from "@/lib/admin/packages";
import { useCatalogEditor } from "../../useCatalogEditor";
import { savePackage } from "./actions";

const input = "mt-1 min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 text-foreground";
const descriptions = [
  ["homeDescription", "Homepage description"],
  ["catalogDescription", "Catalog description"],
  ["summary", "Detail description"],
] as const;

export default function PackageForm({ entry, editable }: { entry: AdminPackage; editable: boolean }) {
  const { draft, dirty, result, action, pending, change } = useCatalogEditor({
    name: entry.name,
    duration: entry.duration_label,
    price: (entry.price_minor / 100).toFixed(2),
    order: String(entry.display_order),
    homeDescription: entry.home_description,
    catalogDescription: entry.catalog_description,
    summary: entry.summary,
    published: String(entry.published),
  }, entry.edit_version, savePackage.bind(null, entry.id));

  return (
    <form action={action} className="mt-6">
      <fieldset disabled={!editable || pending} className="grid gap-5 disabled:opacity-80">
        <legend className="sr-only">Package fields</legend>
        <input type="hidden" name="version" value={result.version} />
        <label className="font-semibold text-primary">
          Name
          <input className={input} name="name" value={draft.name} onChange={(event) => change("name", event.target.value)} required maxLength={120} />
        </label>
        <label className="font-semibold text-primary">
          Duration
          <input className={input} name="duration" value={draft.duration} onChange={(event) => change("duration", event.target.value)} required maxLength={120} />
        </label>
        {descriptions.map(([field, label]) => (
          <label key={field} className="font-semibold text-primary">
            {label}
            <textarea className={input} name={field} value={draft[field]} onChange={(event) => change(field, event.target.value)} rows={4} required maxLength={5000} />
          </label>
        ))}
        <label className="font-semibold text-primary">
          Price (NPR)
          <input className={input} name="price" inputMode="decimal" value={draft.price} onChange={(event) => change("price", event.target.value)}
            pattern="[0-9]{1,8}([.][0-9]{1,2})?" aria-describedby="package-price-hint" required />
          <span id="package-price-hint" className="mt-1 block text-sm font-normal text-muted">Linked therapy listings use this price.</span>
        </label>
        <label className="font-semibold text-primary">
          Catalog order
          <input className={input} type="number" min={0} max={2147483647} name="order" value={draft.order} onChange={(event) => change("order", event.target.value)} required />
        </label>
        <label className="font-semibold text-primary">
          Publication
          <select className={input} name="published" value={draft.published} onChange={(event) => change("published", event.target.value)}>
            <option value="false">Unpublished</option>
            <option value="true">Published</option>
          </select>
        </label>
        <button type="submit" className="min-h-11 justify-self-start rounded-full bg-primary px-6 font-semibold text-background disabled:cursor-not-allowed">
          {pending ? "Saving..." : "Save package"}
        </button>
      </fieldset>
      {pending && <p role="status" className="mt-3 text-sm text-muted">Saving package.</p>}
      {dirty && !pending && <p className="mt-3 text-sm text-muted">Unsaved changes.</p>}
      {result.message && !pending && (
        <p role={result.saved ? "status" : "alert"} className="mt-3 text-sm font-semibold text-primary">{result.message}</p>
      )}
    </form>
  );
}
