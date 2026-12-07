"use client";

import Link from "next/link";
import { Film, Quote } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { manageReviews } from "./actions";
import { ReviewToast } from "./ReviewControls";
import { primaryClass, secondaryClass } from "./styles";

type Row = {
  id: string; type: "video" | "text"; title: string | null; customerName: string | null;
  poster: string | null; isPublished: boolean; createdAt: string; sortOrder: number;
};

const formatter = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export default function ReviewTable({ rows, blocked }: { rows: Row[]; blocked: boolean }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<{ error?: string; message?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string[]>([]);
  const confirmDialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const visible = selected.filter((id) => rows.some((row) => row.id === id));

  useEffect(() => {
    try {
      const message = sessionStorage.getItem("review-admin-feedback");
      if (message) {
        sessionStorage.removeItem("review-admin-feedback");
        queueMicrotask(() => setResult({ message }));
      }
    } catch { /* Session storage can be disabled. */ }
  }, []);

  async function change(ids: string[], operation: "publish" | "unpublish" | "delete") {
    if (busy) return;
    setBusy(true);
    setResult(null);
    try {
      const response = await manageReviews(ids, operation);
      setResult(response);
      if (!("error" in response)) setSelected([]);
      router.refresh();
    } catch {
      setResult({ error: "Could not complete this review action." });
    } finally {
      setBusy(false);
    }
  }

  function askDelete(ids: string[]) {
    setDeleting(ids);
    confirmDialog.current?.showModal();
  }

  return (
    <>
      {!!rows.length && (
        <>
          <div className="my-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-2 text-muted">{visible.length} selected</span>
            <button className={secondaryClass} disabled={blocked || busy || !visible.length} onClick={() => void change(visible, "publish")}>Publish</button>
            <button className={secondaryClass} disabled={blocked || busy || !visible.length} onClick={() => void change(visible, "unpublish")}>Unpublish</button>
            <button className={secondaryClass} disabled={blocked || busy || !visible.length} onClick={() => askDelete(visible)}>Delete</button>
          </div>
          <div className="relative min-w-0 max-w-full overflow-x-auto rounded-lg border border-border bg-surface" tabIndex={0} role="region" aria-label="Saved reviews table">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="bg-secondary text-primary">
                <tr>
                  <th scope="col" className="p-3">
                    <input type="checkbox" aria-label="Select all visible reviews" disabled={blocked || busy}
                      checked={visible.length === rows.length}
                      onChange={(event) => setSelected(event.target.checked ? rows.map((row) => row.id) : [])} />
                  </th>
                  {["Review", "Type", "Customer", "Status", "Date", "Order", "Actions"].map((label) => (
                    <th scope="col" key={label} className="p-3">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const name = row.title || row.customerName || "Untitled review";
                  return (
                    <tr key={row.id}>
                      <td className="p-3"><input type="checkbox" aria-label={`Select ${name}`} disabled={blocked || busy}
                        checked={visible.includes(row.id)}
                        onChange={(event) => setSelected(event.target.checked ? [...visible, row.id] : visible.filter((id) => id !== row.id))} /></td>
                      <th scope="row" className="p-3 font-semibold text-primary">
                        <div className="flex items-center gap-2">
                          <span className="grid h-10 w-16 shrink-0 place-items-center overflow-hidden rounded bg-secondary">
                            {row.poster ? (
                              // eslint-disable-next-line @next/next/no-img-element -- Review storage supplies delivery URLs.
                              <img src={row.poster} alt="" loading="lazy" className="h-full w-full object-cover" />
                            ) : row.type === "video" ? <Film className="size-4" aria-hidden="true" /> : <Quote className="size-4" aria-hidden="true" />}
                          </span>
                          <span className="max-w-40 break-words">{name}</span>
                        </div>
                      </th>
                      <td className="p-3 capitalize">{row.type}</td>
                      <td className="max-w-32 p-3 break-words">{row.customerName || "—"}</td>
                      <td className="p-3">{row.isPublished ? "Published" : "Draft"}</td>
                      <td className="whitespace-nowrap p-3"><time dateTime={row.createdAt}>{formatter.format(new Date(row.createdAt))}</time></td>
                      <td className="p-3">{row.sortOrder}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <Link href={`/admin/reviews/${row.id}`} className={secondaryClass}>Edit<span className="sr-only"> {name}</span></Link>
                          <button className={secondaryClass} disabled={blocked || busy}
                            onClick={() => askDelete([row.id])}>Delete<span className="sr-only"> {name}</span></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      <dialog ref={confirmDialog} aria-labelledby="delete-review-heading"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-border bg-surface p-6 text-foreground backdrop:bg-foreground/70">
        <h2 id="delete-review-heading" className="font-heading text-3xl text-primary">
          {deleting.length === 1 ? "Delete this review?" : `Delete ${deleting.length} reviews?`}
        </h2>
        <p className="my-4 text-sm text-muted">This permanently removes the selected reviews and their uploaded files.</p>
        <div className="flex gap-3">
          <form method="dialog"><button className={secondaryClass}>Cancel</button></form>
          <button className={primaryClass} onClick={() => {
            confirmDialog.current?.close();
            void change(deleting, "delete");
          }}>Confirm delete</button>
        </div>
      </dialog>
      <ReviewToast result={result} />
    </>
  );
}
