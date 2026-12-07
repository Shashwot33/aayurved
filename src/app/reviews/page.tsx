import BreathingRing from "@/components/motion/BreathingRing";
import FacebookReviewSummary from "@/components/home/FacebookReviewSummary";
import EditorialBackdrop from "@/components/layout/EditorialBackdrop";
import { publicReviews } from "@/lib/reviews/public";
import { contact } from "@/lib/contact";
import { pageMetadata } from "@/lib/site-metadata";
import ReviewGallery from "./ReviewGallery";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/reviews", "Reviews",
    "Video reviews and reflections from guests of Kanchan Ayurvedic Upachar Kendra.");
}

export default async function ReviewsPage() {
  const reviews = await publicReviews();
  const structuredReviews = reviews.filter((review) => review.type === "text" && review.rating !== null)
    .map((review) => ({
      "@type": "Review",
      itemReviewed: { "@type": "LocalBusiness", name: "Kanchan Ayurvedic Upachar Kendra" },
      reviewRating: { "@type": "Rating", ratingValue: review.rating, bestRating: 5, worstRating: 1 },
      reviewBody: review.body,
      datePublished: review.createdAt.slice(0, 10),
      ...(review.customerName && { author: { "@type": "Person", name: review.customerName } }),
    }));

  return (
    <section className="relative">
      <EditorialBackdrop src="/images/editorial/reviews.webp" />
      <div className="relative mx-auto max-w-7xl px-6 py-12 sm:px-8 sm:py-16 lg:px-10">
        <header className="max-w-3xl">
          <p className="flex items-center gap-4 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            <span className="h-px w-10 bg-accent" aria-hidden="true" />
            Guest Stories
          </p>
          <div className="mt-5 flex items-center gap-4">
            <h1 className="font-heading text-5xl text-primary sm:text-6xl">Reviews</h1>
            {!!reviews.length && <BreathingRing />}
          </div>
          <p className="mt-5 leading-relaxed">Hear from guests about their experiences at the clinic.</p>
          <a href={contact.facebookUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block font-semibold text-primary underline decoration-accent underline-offset-4">Read recommendations on Facebook</a>
        </header>
        <FacebookReviewSummary />
        <ReviewGallery reviews={reviews} />
        {!!structuredReviews.length && <script type="application/ld+json" dangerouslySetInnerHTML={{
          __html: JSON.stringify({ "@context": "https://schema.org", "@graph": structuredReviews }).replace(/</g, "\\u003c"),
        }} />}
      </div>
    </section>
  );
}
