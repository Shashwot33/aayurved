"use client";

import { useCatalogEditor } from "../../useCatalogEditor";
import type { AdminTherapy } from "@/lib/admin/therapies";
import { saveTherapy } from "./actions";

const input = "mt-1 min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 text-foreground";

export default function TherapyForm({ therapy, editable }: { therapy: AdminTherapy; editable: boolean }) {
  const { draft, dirty, result, action, pending, change } = useCatalogEditor({
    name: therapy.name,
    description: therapy.description ?? "",
    price: therapy.price_minor === null ? "" : (therapy.price_minor / 100).toFixed(2),
    order: String(therapy.display_order),
    published: String(therapy.published),
  }, therapy.edit_version, saveTherapy.bind(null, therapy.id));

  return (
    <form action={action} className="mt-6">
      <fieldset disabled={!editable || pending} className="grid gap-5 disabled:opacity-80">
        <legend className="sr-only">Therapy fields</legend>
        <input type="hidden" name="version" value={result.version} />
        <label className="font-semibold text-primary">
          Name
          <input className={input} name="name" value={draft.name} onChange={(event) => change("name", event.target.value)} required maxLength={120} />
        </label>
        <label className="font-semibold text-primary">
          Description
          <textarea className={input} name="description" value={draft.description} onChange={(event) => change("description", event.target.value)} rows={5} maxLength={5000} />
        </label>
        {therapy.price_minor === null ? (
          <p className="text-sm text-muted">This listing uses its linked package price.</p>
        ) : (
          <label className="font-semibold text-primary">
            Price (NPR)
            <input className={input} name="price" inputMode="decimal" value={draft.price} onChange={(event) => change("price", event.target.value)}
              pattern="[0-9]{1,8}([.][0-9]{1,2})?" aria-describedby="price-hint" required />
            <span id="price-hint" className="mt-1 block text-sm font-normal text-muted">Enter a number such as 1200 or 1200.50.</span>
          </label>
        )}
        <label className="font-semibold text-primary">
          Catalog order within category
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
          {pending ? "Saving…" : "Save therapy"}
        </button>
      </fieldset>
      {pending && <p role="status" className="mt-3 text-sm text-muted">Saving therapy.</p>}
      {dirty && !pending && <p className="mt-3 text-sm text-muted">Unsaved changes.</p>}
      {result.message && !pending && (
        <p role={result.saved ? "status" : "alert"} className="mt-3 text-sm font-semibold text-primary">{result.message}</p>
      )}
    </form>
  );
}
