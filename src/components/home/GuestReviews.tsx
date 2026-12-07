import FacebookReviewSummary from "@/components/home/FacebookReviewSummary";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight } from "lucide-react";
import { contact } from "@/lib/contact";
import { publicReviews } from "@/lib/reviews/public";
import ReviewGallery from "@/app/reviews/ReviewGallery";

export default async function GuestReviews() {
  await connection();
  const reviews = await publicReviews(8);
  return (
    <section aria-labelledby="home-reviews-heading" className="border-t border-border bg-secondary/45">
      <div className="mx-auto max-w-7xl px-6 py-14 sm:px-8 sm:py-20 lg:px-10">
        <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-widest text-primary">
          <span aria-hidden="true" className="h-px w-10 bg-accent" /> Guest stories
        </p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-5">
          <h2 id="home-reviews-heading" className="font-heading text-4xl font-medium text-primary sm:text-5xl">In Our Guests’ Words</h2>
          <div className="flex flex-wrap gap-4 text-sm font-semibold text-primary">
            <Link href="/reviews" className="underline decoration-accent underline-offset-4">All reviews</Link>
            <a href={contact.facebookUrl} rel="noopener noreferrer" target="_blank"
              className="inline-flex items-center gap-1 underline decoration-accent underline-offset-4">
              Facebook reviews <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>
        <FacebookReviewSummary />
        {reviews.length ? <ReviewGallery reviews={reviews} compact /> :
          <p className="mt-5 text-muted">Visit our Facebook page for more from guests.</p>}
      </div>
    </section>
  );
}
