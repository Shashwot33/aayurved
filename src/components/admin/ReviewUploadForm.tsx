"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";
import type { AdminReview } from "@/lib/admin/content";

type Props = {
  review?: AdminReview;
  action: (formData: FormData) => void | Promise<void>;
};

const maximumVideoSize = 100 * 1024 * 1024;

function safeFilename(file: File): string {
  const base = file.name.replace(/\.[^.]*$/, "").replace(/[^A-Za-z0-9_-]/g, "-").slice(-100);
  const extension = file.type === "video/webm" ? "webm" : "mp4";
  return `reviews/${Date.now()}-${base || "review-video"}.${extension}`;
}

export default function ReviewUploadForm({ action, review }: Props) {
  const [videoUrl, setVideoUrl] = useState(review?.videoUrl ?? "");
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  async function uploadVideo(file: File | undefined) {
    if (!file) return;
    if (!["video/mp4", "video/webm"].includes(file.type)) {
      setUploadMessage("Choose an MP4 or WebM video.");
      return;
    }
    if (file.size > maximumVideoSize) {
      setUploadMessage("Video must be 100 MB or smaller.");
      return;
    }

    setUploading(true);
    setUploadMessage("Preparing secure upload…");
    try {
      const blob = await upload(safeFilename(file), file, {
        access: "public",
        handleUploadUrl: "/api/admin/reviews/upload",
        onUploadProgress: ({ percentage }) => {
          setUploadMessage(`Uploading video: ${Math.round(percentage)}%`);
        },
      });
      setVideoUrl(blob.url);
      setUploadMessage("Video uploaded. Complete the details and save.");
    } catch {
      setUploadMessage("Upload failed. Check storage configuration and try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <form action={action} className="mt-6 space-y-5">
      {review && <input type="hidden" name="id" value={review.id} />}
      <p className="rounded-md border border-border bg-surface p-4 text-sm text-muted">
        Only upload videos with the customer&apos;s permission. MP4 and WebM files up to 100 MB are uploaded directly to Vercel Blob.
      </p>
      <label className="block font-body text-sm font-semibold text-primary">
        Video upload
        <input
          type="file"
          accept="video/mp4,video/webm"
          disabled={uploading}
          onChange={(event) => void uploadVideo(event.currentTarget.files?.[0])}
          className="mt-2 block w-full rounded-md border border-border bg-background p-3 font-normal"
        />
      </label>
      <p role="status" aria-live="polite" className="text-sm text-muted">{uploadMessage}</p>
      <label className="block font-body text-sm font-semibold text-primary">
        Or paste a YouTube, Vimeo, or uploaded Blob URL
        <input
          required
          type="url"
          name="videoUrl"
          value={videoUrl}
          onChange={(event) => setVideoUrl(event.target.value)}
          maxLength={2048}
          className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block font-body text-sm font-semibold text-primary">
          Review title
          <input required name="title" defaultValue={review?.title ?? ""} maxLength={180} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
        </label>
        <label className="block font-body text-sm font-semibold text-primary">
          Customer first name (optional)
          <input name="firstName" defaultValue={review?.firstName ?? ""} maxLength={80} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
        </label>
        <label className="block font-body text-sm font-semibold text-primary">
          Thumbnail URL (optional)
          <input name="thumbnailUrl" type="url" defaultValue={review?.thumbnailUrl ?? ""} maxLength={2048} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
        </label>
        <label className="block font-body text-sm font-semibold text-primary">
          Display order
          <input name="displayOrder" type="number" min={0} max={999} defaultValue={review?.displayOrder ?? 0} className="mt-2 min-h-11 w-full rounded-md border border-border bg-background px-3 font-normal text-foreground" />
        </label>
      </div>
      <label className="block font-body text-sm font-semibold text-primary">
        Caption (optional)
        <textarea name="caption" rows={3} defaultValue={review?.caption ?? ""} maxLength={1000} className="mt-2 w-full rounded-md border border-border bg-background p-3 font-normal text-foreground" />
      </label>
      <label className="flex items-center gap-3 font-body text-sm font-semibold text-primary">
        <input type="checkbox" name="published" defaultChecked={review?.published ?? false} className="h-4 w-4 accent-primary" />
        Publish review
      </label>
      <button disabled={uploading} type="submit" className="min-h-12 rounded-full bg-primary px-8 font-body text-sm font-semibold text-background disabled:opacity-50">
        {review ? "Update review" : "Save review"}
      </button>
    </form>
  );
}
