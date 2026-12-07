import type { TreatmentPackage } from "@/types/services";
﻿import PackageCards from "@/components/services/PackageCards";

export default function SpaPackages({ packages }: { packages: readonly TreatmentPackage[] }) {
  return (
    <section
      aria-labelledby="spa-packages-heading"
      className="bg-background text-foreground"
    >
      <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="max-w-2xl">
          <p className="flex items-center gap-4 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            <span aria-hidden="true" className="h-px w-10 bg-accent" />
            Curated Experiences
          </p>
          <h2
            id="spa-packages-heading"
            className="mt-4 font-heading text-4xl font-medium leading-tight text-primary sm:text-5xl"
          >
            Treatment Plans &amp; Combinations
          </h2>
          <p className="mt-5 max-w-xl font-body text-base leading-relaxed">
            Longer courses of Ayurvedic care and combined treatments from our
            catalog, for those who would like to go beyond a single session.
          </p>
        </div>

        <PackageCards context="home" packages={packages} />
      </div>
    </section>
  );
}
