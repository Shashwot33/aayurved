import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ServiceDetail from "@/components/services/ServiceDetail";
import { catalogPackage } from "@/lib/catalog";
import { pageMetadata } from "@/lib/site-metadata";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const offering = await catalogPackage(slug);
  if (!offering) return { title: "Package not found" };

  return pageMetadata(
    `/services/packages/${offering.slug}`,
    offering.name,
    offering.shortDescription,
  );
}

export default async function PackagePage({ params }: PageProps) {
  const { slug } = await params;
  const offering = await catalogPackage(slug);
  if (!offering) notFound();

  return (
    <ServiceDetail
      service={offering}
      backHref="/services/packages"
      backLabel="Back to Packages"
    />
  );
}
