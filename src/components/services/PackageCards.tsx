import ImageReveal from "@/components/motion/ImageReveal";
import RevealGroup from "@/components/motion/RevealGroup";
import Link from "next/link";
import { ArrowRight, Leaf } from "lucide-react";
import type { TreatmentPackage } from "@/types/services";
import ImageOrPlaceholder from "./ImageOrPlaceholder";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export default function PackageCards({ context, packages }: { context: "home" | "catalog"; packages: readonly TreatmentPackage[] }) {
  const isHome = context === "home";
  const Heading = isHome ? "h3" : "h2";

  return (
    <RevealGroup className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {packages.map((pkg) => (
          <Link key={pkg.slug}
            href={`/services/packages/${pkg.slug}`}
            className={`group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface p-3 transition-[border-color,box-shadow,transform] duration-500 hover:border-accent hover:shadow-lg motion-safe:hover:-translate-y-1 ${focusRing}`}
          >
            <div className="relative flex h-full flex-col rounded-md border border-accent/60 px-4 pb-8 pt-9 transition-colors duration-300 group-hover:border-accent sm:px-6">
              <ImageReveal className="mb-6 overflow-hidden rounded-sm">
              <ImageOrPlaceholder
                src={pkg.image}
                alt={pkg.imageAlt}
                sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                className="aspect-[4/3]"
              />
              </ImageReveal>
              <Leaf
                aria-hidden="true"
                strokeWidth={1}
                className="pointer-events-none absolute right-4 top-4 h-14 w-14 rotate-12 text-accent/30"
              />

              <p className="flex items-center gap-3 font-body text-xs font-semibold uppercase tracking-[0.24em] text-accent-strong">
                <span aria-hidden="true" className="h-px w-8 bg-accent" />
                <span className="text-primary/80">{pkg.type}</span>
              </p>

              <Heading className="mt-6 pr-2 font-heading text-3xl font-semibold leading-tight text-primary sm:text-[2rem]">
                {pkg.name}
              </Heading>
              {isHome && pkg.variant ? (
                <p className="mt-2 font-body text-xs font-semibold uppercase tracking-[0.18em] text-primary/80">
                  {pkg.variant}
                </p>
              ) : null}
              <p className="mt-4 font-body text-[0.9375rem] leading-relaxed">
                {pkg.hook || (isHome ? pkg.homeDescription : pkg.catalogDescription)}
              </p>

              <div className="mt-auto pt-8">
                <dl className="flex flex-wrap items-end gap-x-5 gap-y-3 border-t border-border pt-5 font-body text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-[0.15em] opacity-80">
                      Duration
                    </dt>
                    <dd className="mt-1 font-medium">{pkg.duration}</dd>
                  </div>
                </dl>

                <span className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-3 font-body text-sm font-semibold text-background transition-opacity group-hover:opacity-90">
                  View details
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                    strokeWidth={1.75}
                  />
                </span>
              </div>
            </div>
          </Link>
      ))}
    </RevealGroup>
  );
}
