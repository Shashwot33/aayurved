import Reveal from "@/components/motion/Reveal";
import { therapyCardSummary } from "@/lib/therapy-card";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import FeaturedVideo from "@/components/home/FeaturedVideo";
import TherapyHoverCard from "@/components/home/TherapyHoverCard";
import type { TherapyDetail, TreatmentPackage } from "@/types/services";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
export default function FeaturedTreatments({
  therapies,
  packages,
}: {
  therapies: readonly TherapyDetail[];
  packages: readonly TreatmentPackage[];
}) {

  return (
    <section
      aria-labelledby="featured-treatments-heading"
      className="bg-background text-foreground"
    >
      <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[42fr_58fr] lg:gap-20">
          {/* Media: sticky on desktop only. top offset clears the 72px navbar plus breathing room. */}
          <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
            <FeaturedVideo />
          </div>

          {/* Content */}
          <div className="min-w-0">
            <p className="flex items-center gap-4 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              <span aria-hidden="true" className="h-px w-10 bg-accent" />
              Featured Treatments
            </p>
            <Reveal as="h2"
              id="featured-treatments-heading"
              className="mt-4 font-heading text-4xl font-medium leading-tight text-primary sm:text-5xl"
            >
              Where Most People Start
            </Reveal>
            <p className="mt-5 max-w-lg font-body text-base leading-relaxed">
              A gentle introduction to massage and Ayurvedic-inspired therapies.
              Choose a treatment to learn more about what it involves.
            </p>

            <TherapyHoverCard therapies={therapies.map(therapyCardSummary)} packages={packages.map(therapyCardSummary)} />

            <Link
              href="/services/therapies"
              className={`mt-10 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-8 font-body text-sm font-semibold tracking-wide text-background transition-opacity hover:opacity-90 ${focusRing}`}
            >
              Explore All Therapies
              <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
