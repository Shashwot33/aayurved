import EditorialBackdrop from "@/components/layout/EditorialBackdrop";
import { catalogPackages } from "@/lib/catalog";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PackageCards from "@/components/services/PackageCards";
import { pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata(
  "/services/packages",
  "Treatment Plans & Combinations",
  "Explore treatment plans and combinations at Kanchan Ayurvedic Upachar Kendra in Madhyapur Thimi–4, Bhaktapur.",
);

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export default async function PackagesPage() {
  const packages = await catalogPackages();
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <EditorialBackdrop src="/images/editorial/membership.webp" />
      <div className="relative mx-auto max-w-7xl px-6 py-8 sm:px-8 sm:py-10 lg:px-10">
        <Link
          href="/"
          className={`inline-flex items-center gap-2 font-body text-sm font-semibold text-primary hover:opacity-80 ${focusRing}`}
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to Home
        </Link>

        <header className="mt-3 max-w-3xl">
          <p className="flex items-center gap-4 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            <span aria-hidden="true" className="h-px w-10 bg-accent" />
            Kanchan Ayurvedic Upachar Kendra
          </p>

          <h1 className="mt-3 font-heading text-3xl font-medium leading-tight text-primary sm:text-4xl">
            Our Treatment Packages
          </h1>

          <p className="mt-2 max-w-2xl font-body text-sm leading-relaxed">
            Explore our listed Ayurvedic treatment plans and combinations.
            Select an offering to view its duration and details.
          </p>
        </header>

        <PackageCards context="catalog" packages={packages} />
      </div>
    </div>
  );
}
