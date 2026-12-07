import type { MetadataRoute } from "next";
import { catalogPackages, publishedTherapySlugs } from "@/lib/catalog";
import { siteOrigin } from "@/lib/site-metadata";
import { publishedBlogPosts } from "@/lib/content";
import { panchakarmaPractices } from "@/data/panchakarma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteOrigin) return [];

  const [therapySlugs, packages, posts] = await Promise.all([
    publishedTherapySlugs(),
    catalogPackages(),
    publishedBlogPosts(),
  ]);
  const paths = [
    "/",
    "/about",
    "/membership",
    "/contact",
    "/credentials",
    "/reviews",
    "/blog",
    "/services/therapies",
    "/services/packages",
    ...panchakarmaPractices.map(({ slug }) => `/services/panchakarma/${slug}`),
    ...therapySlugs.map((slug) => `/services/therapies/${slug}`),
    ...packages.map(({ slug }) => `/services/packages/${slug}`),
    ...posts.map(({ slug }) => `/blog/${slug}`),
  ];

  return paths.map((path) => ({ url: new URL(path, siteOrigin).href }));
}
