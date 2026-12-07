import "server-only";

import { reviewRepo } from "@/lib/db";
import { reviewMediaUrl } from "@/lib/storage";
import { reviewEmbed } from "./video";

export async function publicReviews(limit?: number) {
  const { items } = await reviewRepo.list({ publishedOnly: true, limit }).catch((error) => {
    console.error("Could not load published reviews", error);
    return { items: [] };
  });
  return items.map((item) => ({
    id: item.id,
    type: item.type,
    title: item.title,
    customerName: item.type === "video" ? item.customerName?.split(/\s+/)[0] ?? null : item.customerName,
    caption: item.caption,
    body: item.body,
    rating: item.rating,
    createdAt: item.createdAt,
    portrait: item.portrait,
    embed: item.externalVideoUrl ? reviewEmbed(item.externalVideoUrl) : null,
    videoUrl: reviewMediaUrl(item, "video"),
    posterUrl: reviewMediaUrl(item, "poster"),
  }));
}
