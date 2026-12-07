import EditorialBackdrop from "@/components/layout/EditorialBackdrop";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import TherapyCards from "@/components/services/TherapyCards";
import PanchakarmaGroup from "@/components/services/PanchakarmaGroup";
import { catalogTherapyCategories } from "@/lib/catalog";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata(
  "/services/therapies",
  "Treatments & Therapies",
  "Ayurvedic treatments and therapies offered at Kanchan Ayurvedic Upachar Kendra, Madhyapur Thimi–4, Bhaktapur, Nepal.",
);

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export default async function TherapiesPage() {
  const therapyCategories = await catalogTherapyCategories();

  return (
    <div className="relative bg-background text-foreground">
      <EditorialBackdrop src="/images/editorial/treatments.webp" />
      <div className="relative mx-auto max-w-7xl px-6 py-10 sm:px-8 sm:py-12 lg:px-10">
        <Link
          href="/"
          className={`inline-flex items-center gap-2 rounded-sm font-body text-sm font-semibold text-primary transition-opacity hover:opacity-80 ${focusRing}`}
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
          Back to Home
        </Link>

        <header className="mt-6 max-w-3xl">
          <p className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Kanchan Ayurvedic Upachar Kendra
          </p>
          <h1 className="mt-4 font-heading text-4xl font-medium leading-tight text-primary sm:text-5xl lg:text-6xl">
            Treatments &amp; Therapies
          </h1>
          <p className="mt-5 max-w-2xl font-body text-base leading-relaxed text-foreground/80">
            Browse all available therapies by category. Open any therapy card for more details, or contact the centre for guidance.
          </p>
        </header>

        <PanchakarmaGroup />
        <TherapyCards categories={therapyCategories} />
      </div>
    </div>
  );
}
