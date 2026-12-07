import type { TherapyDetail } from "@/types/services";

export function relatedServices<T extends Pick<TherapyDetail, "slug" | "category" | "relatedSlugs">>(
  service: T, published: readonly T[],
): T[] {
  const seen = new Set([service.slug]);
  const bySlug = new Map(published.map((item) => [item.slug, item]));
  const results: T[] = [];
  for (const slug of [...service.relatedSlugs, ...published.filter((item) => item.category === service.category).map((item) => item.slug)]) {
    const item = bySlug.get(slug);
    if (!item || seen.has(slug)) continue;
    seen.add(slug);
    results.push(item);
  }
  return results.slice(0, Math.max(3, service.relatedSlugs.length));
}
