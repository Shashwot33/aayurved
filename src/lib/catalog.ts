import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { packages } from "@/data/packages";
import { featuredTherapies, therapies, therapyCategories } from "@/data/therapies";
import * as database from "@/lib/db/catalog";
import { offeringDetail, offeringPackage, publishedOfferings } from "@/lib/db/offerings";
import type { TherapyDetail, TherapyCategory } from "@/types/services";

export function catalogSource(): "static" | "database" {
  const source = process.env.CATALOG_SOURCE ?? "static";
  if (source !== "static" && source !== "database") {
    throw new Error("Set CATALOG_SOURCE to static or database.");
  }
  return source;
}

async function usesDatabase(): Promise<boolean> {
  if (catalogSource() === "static") return false;
  // Keep database reads out of the build and the full-route cache.
  await connection();
  return true;
}

export async function featuredCatalogTherapies() {
  if (!(await usesDatabase())) return featuredTherapies;
  return (await database.listFeaturedTherapies()).flatMap((record) => {
    const detail = therapies.find((therapy) => therapy.slug === record.slug);
    return detail ? [{ ...detail, ...record }] : [];
  });
}

export async function catalogTherapies() {
  const added = (await publishedOfferings()).filter(({ kind }) => kind === "therapy").map(offeringDetail);
  if (!(await usesDatabase())) return [...therapies, ...added];
  const base = (await database.listTherapies()).flatMap((record) => {
    const detail = therapies.find((therapy) => therapy.slug === record.slug);
    return detail ? [{ ...detail, ...record }] : [];
  });
  return [...base, ...added];
}

export async function catalogTherapyCategories(): Promise<TherapyCategory[]> {
  const added = (await publishedOfferings()).filter(({ kind }) => kind === "therapy");
  const databaseMode = await usesDatabase();

  const packageSlugs = new Set(packages.map(({ slug }) => slug));
  const categories = (databaseMode ? await database.listTherapyCategories() : therapyCategories).map((category) => ({
    ...category,
    services: category.services.map((service) => ({
      ...service,
      ...(packageSlugs.has(service.id) && {
        href: `/services/packages/${service.id}`,
      }),
    })),
  }));
  const grouped = new Map<string, TherapyCategory>();
  for (const item of added) {
    const key = item.category.toLowerCase();
    let group = grouped.get(key);
    if (!group) {
      group = { id: "editorial-" + item.slug, title: item.category, services: [] };
      grouped.set(key, group);
    }
    grouped.set(key, { ...group, services: [...group.services, { id: item.slug, slug: item.slug, name: item.name, price: "", image: offeringDetail(item).image }] });
  }
  return [...categories, ...grouped.values()];
}

export async function catalogPackages() {
  const added = (await publishedOfferings()).filter(({ kind }) => kind === "package").map(offeringPackage);
  if (!(await usesDatabase())) return [...packages, ...added];
  const base = (await database.listPackages()).flatMap((record) => {
    const detail = packages.find((entry) => entry.slug === record.slug);
    return detail ? [{ ...detail, ...record }] : [];
  });
  return [...base, ...added];
}

export const catalogTherapy = cache(async (slug: string): Promise<TherapyDetail | null> => {
  const detail = therapies.find((therapy) => therapy.slug === slug);
  if (!detail) {
    const created = (await publishedOfferings()).find((item) => item.kind === "therapy" && item.slug === slug);
    return created ? offeringDetail(created) : null;
  }
  if (!(await usesDatabase())) return detail ?? null;

  const published = await database.findTherapy(slug);
  return published && detail
    ? { ...detail, ...published }
    : null;
});

export const catalogPackage = cache(async (slug: string) => {
  const detail = packages.find((entry) => entry.slug === slug);
  if (!detail) {
    const created = (await publishedOfferings()).find((item) => item.kind === "package" && item.slug === slug);
    return created ? offeringPackage(created) : null;
  }
  if (!(await usesDatabase())) return detail ?? null;

  const published = await database.findPackage(slug);
  return published && detail ? { ...detail, ...published } : null;
});

export async function publishedTherapySlugs() {
  return (await catalogTherapies()).map(({ slug }) => slug);
}
