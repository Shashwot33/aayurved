import { hasProductionLocalStore, reviewHealth } from "@/lib/reviews/server";

export function LocalReviewWarning() {
  if (!hasProductionLocalStore()) return null;
  return <p role="alert" className="mt-4 rounded-lg border border-current bg-surface p-4 font-semibold text-red-800">
    Local test storage: data will be lost on deploy
    {process.env.ALLOW_LOCAL_STORE !== "true" && <span className="mt-1 block text-sm">Review writes are disabled.</span>}
  </p>;
}

export default async function ReviewHealth() {
  const { database, storage } = await reviewHealth();
  return (
    <section className="mt-6 rounded-lg border border-border bg-surface p-4" aria-labelledby="review-health-heading">
      <h2 id="review-health-heading" className="font-heading text-2xl font-semibold text-primary">Review providers</h2>
      <dl className="mt-2 flex flex-wrap gap-4 text-sm">
        <div><dt className="font-semibold">Database</dt><dd>{database.provider} · {database.ready ? "Ready" : "Unavailable"}</dd></div>
        <div><dt className="font-semibold">File storage</dt><dd>{storage.provider} · {storage.ready ? "Ready" : "Unavailable"}</dd></div>
      </dl>
      <LocalReviewWarning />
    </section>
  );
}
