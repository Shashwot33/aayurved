import { Star } from "lucide-react";
import { facebookReviewSummary } from "@/lib/reviews/facebook";

export default async function FacebookReviewSummary() {
  const summary = await facebookReviewSummary();
  if (!summary) return null;
  return <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary">
    <Star aria-hidden="true" className="size-4 fill-current text-accent-strong" />
    {summary.rating.toFixed(1)} / 5 on Facebook · {summary.count.toLocaleString("en")} ratings
  </p>;
}
