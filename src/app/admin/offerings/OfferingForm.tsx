"use client";

import { useActionState, useState } from "react";
import type { EditorialOffering } from "@/lib/db/offerings";
import { saveOffering } from "./actions";
import { inputClass, primaryClass } from "../reviews/styles";

export default function OfferingForm({ item }: { item: EditorialOffering | null }) {
  const [kind, setKind] = useState(item?.kind ?? "therapy");
  const [message, action, pending] = useActionState(saveOffering.bind(null, item ? { kind: item.kind, slug: item.slug } : null), "");
  return (
    <form action={action} className="rounded-lg border border-border bg-surface p-4 sm:p-6">
      <fieldset disabled={pending} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-semibold">Listing type
          <select className={inputClass} name="kind" value={kind} disabled={Boolean(item)}
            onChange={(event) => setKind(event.target.value === "package" ? "package" : "therapy")}>
            <option value="therapy">Service or therapy</option><option value="package">Package</option>
          </select>
        </label>
        {kind === "package" ? <label className="grid gap-1 text-sm font-semibold">Package format
          <select className={inputClass} name="packageType" defaultValue={item?.packageType ?? "Package"}>
            <option>Package</option><option>Combination</option>
          </select>
        </label> : <input type="hidden" name="packageType" value="Package" />}
        <label className="grid gap-1 text-sm font-semibold">Name
          <input className={inputClass} name="name" required maxLength={150} defaultValue={item?.name} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Category
          <input className={inputClass} name="category" maxLength={100} defaultValue={item?.category} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">Duration
          <input className={inputClass} name="duration" maxLength={100} placeholder="For example, 60 minutes" defaultValue={item?.duration} />
        </label>
        <label className="grid gap-1 text-sm font-semibold sm:col-span-2">Cover photo (JPEG, PNG or WebP, up to 3 MB)
          <input className={inputClass} name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
          {item?.image && <span className="text-xs font-normal text-muted">Choose a photo to replace the current cover.</span>}
        </label>
        <label className="grid gap-1 text-sm font-semibold sm:col-span-2">Short description
          <textarea className={inputClass} name="summary" minLength={5} maxLength={320} rows={2} required defaultValue={item?.summary} />
        </label>
        <label className="grid gap-1 text-sm font-semibold sm:col-span-2">Full description
          <textarea className={inputClass} name="description" minLength={5} maxLength={8000} rows={5} required defaultValue={item?.description} />
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
          <input type="checkbox" name="published" defaultChecked={item?.published} /> Show on the public website
        </label>
      </fieldset>
      <button className={primaryClass + " mt-5"} disabled={pending}>{pending ? "Saving…" : "Save listing"}</button>
      {message && <p role="status" className="mt-3 text-sm text-primary">{message}</p>}
    </form>
  );
}
