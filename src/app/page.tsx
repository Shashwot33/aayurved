import { therapyCardSummary } from "@/lib/therapy-card";
import { catalogPackages, catalogTherapies, featuredCatalogTherapies } from "@/lib/catalog";
import GuestReviews from "@/components/home/GuestReviews";
import Hero from "@/components/home/Hero";
import FeaturedTreatments from "@/components/home/FeaturedTreatments";
import TherapyShowcase from "@/components/home/TherapyShowcase";
import VisitBento from "@/components/home/VisitBento";
import SpaPackages from "@/components/home/SpaPackages";
import ContactSection from "@/components/home/ContactSection";
import { homeDescription, homeTitle, pageMetadata } from "@/lib/site-metadata";

export const metadata = pageMetadata("/", homeTitle, homeDescription);

export default async function Home() {
  const [featured, allTherapies, packages] = await Promise.all([
    featuredCatalogTherapies(),
    catalogTherapies(),
    catalogPackages(),
  ]);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Hero />
      <VisitBento therapies={allTherapies} />
      <FeaturedTreatments therapies={featured} packages={packages} />
      {allTherapies.length > 0 && <TherapyShowcase therapies={allTherapies.map(therapyCardSummary)} />}
      <SpaPackages packages={packages} />
      <ContactSection />
      <GuestReviews />
    </div>
  );
}

