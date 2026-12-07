"use client";

import { deletePackageListing } from "./actions";
import { secondaryClass } from "../reviews/styles";

export default function DeletePackageForm({ slug, name }: { slug: string; name: string }) {
  return (
    <form action={deletePackageListing} onSubmit={(event) => {
      if (!window.confirm(`Permanently delete “${name}”? It will be removed from the public website.`)) event.preventDefault();
    }}>
      <input type="hidden" name="slug" value={slug} />
      <button type="submit" className={secondaryClass} aria-label={`Delete package ${name}`}>Delete</button>
    </form>
  );
}
