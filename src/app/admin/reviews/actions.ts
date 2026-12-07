"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStaffAccess } from "@/lib/admin/auth";
import { reviewRepo } from "@/lib/db";
import type { Review, ReviewInput } from "@/lib/db/types";
import { requireReviewWrites } from "@/lib/reviews/server";
import { readUpload, signUpload } from "@/lib/reviews/upload-token";
import { reviewEmbed } from "@/lib/reviews/video";
import { reviewStorageProvider, storage } from "@/lib/storage";
import { validateUpload } from "@/lib/storage/media";

const idSchema = z.uuid();
const optionalText = (max: number) => z.string().trim().max(max).transform((value) => value || null);
const uploadSchema = z.object({
  kind: z.enum(["video", "poster"]),
  filename: z.string().max(512),
  contentType: z.string().max(80),
  size: z.number().int().positive(),
});
const reviewSchema = z.object({
  type: z.enum(["video", "text"]),
  title: optionalText(180),
  customerName: optionalText(80),
  caption: optionalText(1000),
  body: optionalText(5000),
  externalVideoUrl: optionalText(2048),
  videoToken: z.string().max(4096),
  posterToken: z.string().max(4096),
  removePoster: z.boolean(),
  rating: z.number().int().min(1).max(5).nullable(),
  sortOrder: z.number().int().min(-2147483648).max(2147483647),
  durationSeconds: z.number().int().min(0).max(2147483647).nullable(),
  portrait: z.boolean(),
  isPublished: z.boolean(),
  consentConfirmed: z.boolean(),
});

async function authorize() {
  if ((await getStaffAccess()).status !== "authorized") throw new Error("Owner sign-in is required.");
  requireReviewWrites();
}

function failure(error: unknown) {
  if (error instanceof Error && !(error instanceof z.ZodError) && !("code" in error)) {
    return { error: error.message };
  }
  if (error instanceof z.ZodError) return { error: "Check the review fields and file details." };
  console.error("Review administration failed", error);
  return { error: "The review operation could not be completed." };
}

export async function requestReviewUpload(id: string, data: unknown) {
  try {
    await authorize();
    const reviewId = idSchema.parse(id);
    const spec = uploadSchema.parse(data);
    validateUpload(spec);
    const target = await storage.createUploadTarget(spec);
    const token = await signUpload({ ...spec, key: target.key, reviewId });
    return {
      target: reviewStorageProvider === "local"
        ? { ...target, headers: { ...target.headers, "X-Review-Upload": token } }
        : target,
      token,
    };
  } catch (error) {
    return failure(error);
  }
}

async function fileKey(token: string, kind: "video" | "poster", id: string) {
  const grant = await readUpload(token);
  if (grant.kind !== kind || grant.reviewId !== id) throw new Error("The upload belongs to another review or field.");
  await storage.verify(grant.key, grant);
  return grant.key;
}

function invalidate() {
  revalidatePath("/reviews");
  revalidatePath("/admin/reviews");
}

const mutations = globalThis as typeof globalThis & { reviewOperations?: Promise<unknown> };

function mutate<T>(operation: () => Promise<T>): Promise<T> {
  const next = (mutations.reviewOperations ?? Promise.resolve()).then(operation);
  mutations.reviewOperations = next.catch(() => undefined);
  return next;
}

function mediaKeys(review: Review | null) {
  return [review?.videoStorageKey, review?.posterStorageKey].filter((key): key is string => Boolean(key));
}

export async function discardReviewUpload(id: string, token: string) {
  try {
    await authorize();
    const grant = await readUpload(token);
    if (grant.reviewId !== idSchema.parse(id)) throw new Error("The upload belongs to another review.");
    await mutate(async () => {
      if (!mediaKeys(await reviewRepo.getById(id)).includes(grant.key)) await storage.remove(grant.key);
    });
    return { message: "Upload removed." };
  } catch (error) {
    return failure(error);
  }
}

export async function saveReview(id: string, editing: boolean, data: unknown) {
  try {
    await authorize();
    idSchema.parse(id);
    const values = reviewSchema.parse(data);
    if (values.isPublished && !values.consentConfirmed) throw new Error("Confirm customer permission before publishing.");

    return await mutate(async () => {
      const existing = await reviewRepo.getById(id);
      if (editing && !existing) throw new Error("Review could not be found.");
      if (!editing && existing) return { message: "Review created." };

      const { videoToken, posterToken, removePoster, ...fields } = values;
      const input: ReviewInput = {
        ...fields, videoUrl: null, videoStorageKey: null, posterUrl: null, posterStorageKey: null,
      };
      if (input.type === "text") {
        if (!input.body) throw new Error("Enter the text of the review.");
        Object.assign(input, { externalVideoUrl: null, durationSeconds: null, portrait: false });
      } else {
        Object.assign(input, { body: null, rating: null });
        if (input.externalVideoUrl) {
          if (videoToken) throw new Error("Choose a video file or an external video link.");
          if (!reviewEmbed(input.externalVideoUrl)) throw new Error("Enter a valid HTTPS YouTube or Vimeo video link.");
          Object.assign(input, { durationSeconds: null, portrait: false });
        } else {
          input.videoStorageKey = videoToken ? await fileKey(videoToken, "video", id) : existing?.videoStorageKey ?? null;
          input.videoUrl = input.videoStorageKey ? storage.publicUrl(input.videoStorageKey) : null;
          if (!input.videoUrl) throw new Error("Upload a video or enter an external video link.");
          if (!videoToken) {
            input.durationSeconds = existing?.durationSeconds ?? null;
            input.portrait = existing?.portrait ?? false;
          }
        }
        input.posterStorageKey = posterToken ? await fileKey(posterToken, "poster", id) :
          removePoster ? null : existing?.posterStorageKey ?? null;
        input.posterUrl = input.posterStorageKey ? storage.publicUrl(input.posterStorageKey) : null;
      }

      const now = new Date().toISOString();
      const saved = existing ? await reviewRepo.update(id, input) :
        await reviewRepo.create(input, { id, createdAt: now, updatedAt: now });
      invalidate();
      const removed = await Promise.allSettled(mediaKeys(existing)
        .filter((key) => !mediaKeys(saved).includes(key)).map((key) => storage.remove(key)));
      if (removed.some((result) => result.status === "rejected")) {
        console.error("Could not remove replaced review media", removed);
        return { message: "Review saved. Some replaced files could not be removed." };
      }
      return { message: existing ? "Review updated." : "Review created." };
    });
  } catch (error) {
    return failure(error);
  }
}

export async function manageReviews(ids: string[], operation: "publish" | "unpublish" | "delete") {
  try {
    await authorize();
    const selected = [...new Set(z.array(idSchema).min(1).max(25).parse(ids))];
    z.enum(["publish", "unpublish", "delete"]).parse(operation);
    return await mutate(async () => {
      const rows = await Promise.all(selected.map((id) => reviewRepo.getById(id)));
      if (operation === "publish" && rows.some((row) => !row?.consentConfirmed)) {
        throw new Error("Every selected review needs confirmed customer permission before publishing.");
      }
      await reviewRepo.setPublished(selected, operation === "publish");
      invalidate();
      if (operation === "delete") {
        for (const row of rows) {
          if (!row) continue;
          await Promise.all(mediaKeys(row).map((key) => storage.remove(key)));
          await reviewRepo.remove(row.id);
        }
        invalidate();
      }
      const verb = operation === "publish" ? "published" : operation === "unpublish" ? "unpublished" : "deleted";
      return { message: `Selected reviews ${verb}.` };
    });
  } catch (error) {
    return failure(error);
  }
}
