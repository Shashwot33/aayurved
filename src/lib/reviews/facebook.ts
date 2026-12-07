import "server-only";

import { cache } from "react";
import { z } from "zod";

const ratingSchema = z.object({
  overall_star_rating: z.number().positive().max(5),
  rating_count: z.number().int().positive(),
});

export const facebookReviewSummary = cache(async () => {
  const pageId = process.env.FACEBOOK_PAGE_ID;
  const token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
  if (!pageId || !/^\d+$/.test(pageId) || !token) return null;
  const url = new URL(`https://graph.facebook.com/v27.0/${pageId}`);
  url.searchParams.set("fields", "overall_star_rating,rating_count");
  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return null;
    const result = ratingSchema.safeParse(await response.json());
    return result.success ? { rating: result.data.overall_star_rating, count: result.data.rating_count } : null;
  } catch {
    return null;
  }
});
