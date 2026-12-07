import type { TherapyCardSummary } from "@/types/services";

export function therapyCardSummary({ slug, name, category, duration, image, imageAlt, shortDescription, hook }: TherapyCardSummary): TherapyCardSummary {
  return { slug, name, category, duration, image, imageAlt, shortDescription, hook };
}
