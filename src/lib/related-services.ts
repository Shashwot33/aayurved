import type { TherapyDetail } from "@/types/services";

function categoryKey(category: string) {
  return category.trim().toLowerCase();
}

export function relatedServices<T extends Pick<TherapyDetail, "slug" | "category" | "relatedSlugs">>(
  service: T, published: readonly T[],
): T[] {
  const seen = new Set([service.slug]);
  const bySlug = new Map(published.map((item) => [item.slug, item]));
  const results: T[] = [];
  const category = categoryKey(service.category);
  const sameCategory = published.filter((item) => category && categoryKey(item.category) === category);
  const reciprocal = published.filter((item) => item.relatedSlugs.includes(service.slug));
  for (const slug of [...service.relatedSlugs, ...sameCategory.map((item) => item.slug), ...reciprocal.map((item) => item.slug)]) {
    const item = bySlug.get(slug);
    if (!item || seen.has(slug)) continue;
    seen.add(slug);
    results.push(item);
  }
  return results.slice(0, Math.max(3, service.relatedSlugs.length));
}
