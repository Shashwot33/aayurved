import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ServiceDetail from "@/components/services/ServiceDetail";
import { catalogTherapy } from "@/lib/catalog";
import { pageMetadata } from "@/lib/site-metadata";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const treatment = await catalogTherapy(slug);
  if (!treatment) return { title: "Treatment not found" };

  return pageMetadata(
    `/services/therapies/${treatment.slug}`,
    treatment.name,
    treatment.shortDescription,
  );
}

export default async function TreatmentPage({ params }: PageProps) {
  const { slug } = await params;
  const treatment = await catalogTherapy(slug);
  if (!treatment) notFound();

  return (
    <ServiceDetail
      service={treatment}
      backHref="/services/therapies"
      backLabel="Back to Treatments & Therapies"
    />
  );
}
