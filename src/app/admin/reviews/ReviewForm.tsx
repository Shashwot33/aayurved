"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import type { Review } from "@/lib/db/types";
import type { UploadTarget } from "@/lib/storage/types";
import { discardReviewUpload, requestReviewUpload, saveReview } from "./actions";
import { ReviewToast } from "./ReviewControls";
import { inputClass, primaryClass, secondaryClass } from "./styles";

type MediaDetails = { durationSeconds: number | null; portrait: boolean; poster: File | null };

async function inspectVideo(file: File, capturePoster: boolean): Promise<MediaDetails> {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  const url = URL.createObjectURL(file);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      timer = setTimeout(reject, 3500);
      video.onloadeddata = () => resolve();
      video.onerror = () => reject();
      video.src = url;
    });
    const { videoWidth, videoHeight, duration } = video;
    let poster = null;
    if (capturePoster && videoWidth && videoHeight) {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 720 / Math.max(videoWidth, videoHeight));
      canvas.width = Math.max(1, Math.round(videoWidth * scale));
      canvas.height = Math.max(1, Math.round(videoHeight * scale));
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
      if (blob) poster = new File([blob], "video-poster.jpg", { type: "image/jpeg" });
    }
    return { portrait: videoHeight > videoWidth, durationSeconds: Number.isFinite(duration) ? Math.round(duration) : null, poster };
  } catch {
    return { portrait: false, durationSeconds: null, poster: null };
  } finally {
    clearTimeout(timer);
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

function sendFile(target: UploadTarget, file: File, signal: AbortSignal, onProgress: (value: number) => void) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    signal.addEventListener("abort", abort, { once: true });
    xhr.open(target.method, target.uploadUrl);
    for (const [name, value] of Object.entries(target.headers ?? {})) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onloadend = () => signal.removeEventListener("abort", abort);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(target.uploadUrl.startsWith("/") && xhr.responseText && !xhr.responseText.startsWith("<")
        ? xhr.responseText : "The file upload failed."));
    };
    xhr.onerror = () => reject(new Error("Could not reach the upload server."));
    xhr.onabort = () => reject(new DOMException("Upload cancelled.", "AbortError"));
    if (target.fields) {
      const form = new FormData();
      for (const [name, value] of Object.entries(target.fields)) form.append(name, value);
      form.append("file", file);
      xhr.send(form);
    } else {
      xhr.setRequestHeader("Content-Type", file.type);
      xhr.send(file);
    }
  });
}

const feedbackKey = "review-admin-feedback";

export default function ReviewForm({ id, review, maximum, blocked }: {
  id: string; review?: Review; maximum: number; blocked: boolean;
}) {
  const [type, setType] = useState(review?.type ?? "video");
  const [source, setSource] = useState(review?.externalVideoUrl ? "link" : "file");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ kind: string; value: number } | null>(null);
  const [result, setResult] = useState<{ error?: string; message?: string } | null>(null);
  const controller = useRef<AbortController | null>(null);
  const reduced = useReducedMotion();
  const router = useRouter();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked || controller.current) return;
    const data = new FormData(event.currentTarget);
    const string = (key: string) => String(data.get(key) ?? "");
    const file = (key: string) => {
      const value = data.get(key);
      return value instanceof File && value.size ? value : null;
    };
    const isPublished = data.has("isPublished");
    const consentConfirmed = data.has("consentConfirmed");
    if (isPublished && !consentConfirmed) {
      setResult({ error: "Confirm customer permission before publishing." });
      return;
    }

    const upload = new AbortController();
    controller.current = upload;
    const tokens: string[] = [];
    setBusy(true);
    setResult(null);
    let saved = false;
    try {
      async function send(kind: "video" | "poster", selection: File) {
        upload.signal.throwIfAborted();
        setProgress({ kind, value: 0 });
        const reply = await requestReviewUpload(id, {
          kind, filename: selection.name, size: selection.size, contentType: selection.type,
        });
        if ("error" in reply) throw new Error(reply.error);
        tokens.push(reply.token);
        await sendFile(reply.target, selection, upload.signal, (value) => setProgress({ kind, value }));
        return reply.token;
      }

      let videoToken = "";
      let posterToken = "";
      let portrait = false;
      let durationSeconds: number | null = null;
      const selectedVideo = type === "video" && source === "file" ? file("video") : null;
      let poster = type === "video" ? file("poster") : null;
      if (selectedVideo) {
        videoToken = await send("video", selectedVideo);
        const details = await inspectVideo(selectedVideo, !poster && !data.has("removePoster"));
        poster ??= details.poster;
        portrait = details.portrait;
        durationSeconds = details.durationSeconds;
      }
      if (poster) posterToken = await send("poster", poster);
      upload.signal.throwIfAborted();
      setProgress(null);

      const reply = await saveReview(id, Boolean(review), {
        type, title: string("title"), customerName: string("customerName"), caption: string("caption"),
        body: string("body"), rating: string("rating") ? Number(string("rating")) : null,
        externalVideoUrl: source === "link" ? string("externalVideoUrl") : "",
        videoToken, posterToken, removePoster: data.has("removePoster"),
        sortOrder: Number(string("sortOrder")), portrait, durationSeconds, isPublished, consentConfirmed,
      });
      if ("error" in reply) throw new Error(reply.error);
      saved = true;
      if (reply.message) {
        setResult({ message: reply.message });
        try { sessionStorage.setItem(feedbackKey, reply.message); } catch { /* Feedback is already visible. */ }
      }
      router.push("/admin/reviews");
    } catch (error) {
      setResult({ error: upload.signal.aborted ? "Upload cancelled." :
        error instanceof Error ? error.message : "Could not save the review." });
    } finally {
      if (!saved) await Promise.allSettled(tokens.map((token) => discardReviewUpload(id, token)));
      controller.current = null;
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="mt-5 space-y-5">
      <fieldset disabled={blocked || busy} className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold">Type
          <select className={inputClass} value={type} onChange={(event) => setType(event.target.value as typeof type)}>
            <option value="video">Video</option><option value="text">Text</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm font-semibold">Sort order
          <input className={inputClass} name="sortOrder" type="number" defaultValue={review?.sortOrder ?? 0}
            min={-2147483648} max={2147483647} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold">Title (optional)
          <input className={inputClass} name="title" maxLength={180} defaultValue={review?.title ?? ""} />
        </label>
        <label className="grid gap-2 text-sm font-semibold">Customer name (optional)
          <input className={inputClass} name="customerName" placeholder="First name recommended"
            maxLength={80} defaultValue={review?.customerName ?? ""} />
        </label>
        <label className="grid gap-2 text-sm font-semibold sm:col-span-2">Caption (optional)
          <textarea className={inputClass} name="caption" maxLength={1000} rows={2} defaultValue={review?.caption ?? ""} />
        </label>
        {type === "video" ? (
          <>
            <label className="grid gap-2 text-sm font-semibold">Video source
              <select className={inputClass} value={source} onChange={(event) => setSource(event.target.value === "link" ? "link" : "file")}>
                <option value="file">Upload a file</option><option value="link">YouTube or Vimeo</option>
              </select>
            </label>
            {source === "file" ? (
              <label className="grid gap-2 text-sm font-semibold">
                {review?.videoUrl ? "Replace video" : "Video file"} (MP4 or WebM, up to {maximum} MB)
                <input className={inputClass} name="video" type="file" accept="video/mp4,video/webm" required={!review?.videoUrl} />
              </label>
            ) : (
              <label className="grid gap-2 text-sm font-semibold">Video URL
                <input className={inputClass} name="externalVideoUrl" type="url" required maxLength={2048}
                  defaultValue={review?.externalVideoUrl ?? ""} />
              </label>
            )}
            <label className="grid gap-2 text-sm font-semibold sm:col-span-2">Poster (optional, JPEG, PNG or WebP, up to 3 MB)
              <input className={inputClass} name="poster" type="file" accept="image/jpeg,image/png,image/webp" />
            </label>
            {review?.posterUrl && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removePoster" /> Remove current poster</label>}
          </>
        ) : (
          <>
            <label className="grid gap-2 text-sm font-semibold sm:col-span-2">Review text
              <textarea className={inputClass} name="body" maxLength={5000} rows={5} required defaultValue={review?.body ?? ""} />
            </label>
            <label className="grid gap-2 text-sm font-semibold">Rating (optional)
              <select className={inputClass} name="rating" defaultValue={review?.rating ?? ""}>
                <option value="">None</option>
                {[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating}</option>)}
              </select>
            </label>
          </>
        )}
        <div className="flex flex-col gap-3 sm:col-span-2">
          <label className="flex items-start gap-2 text-sm font-semibold">
            <input className="mt-1" type="checkbox" name="consentConfirmed" defaultChecked={review?.consentConfirmed} />
            I have this customer&apos;s permission to publish this review
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" name="isPublished" defaultChecked={review?.isPublished} /> Published
          </label>
        </div>
      </fieldset>
      {progress && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>Uploading {progress.kind} · {Math.round(progress.value * 100)}%</span>
            <button type="button" className={secondaryClass} onClick={() => controller.current?.abort()}>Cancel</button>
          </div>
          <div role="progressbar" aria-label={`Uploading ${progress.kind}`} aria-valuenow={Math.round(progress.value * 100)}
            className="h-2 overflow-hidden rounded-full bg-secondary">
            <div className={`h-full bg-primary ${reduced ? "" : "transition-[width] duration-200"}`}
              style={{ width: `${progress.value * 100}%` }} />
          </div>
        </div>
      )}
      <button type="submit" disabled={blocked || busy} className={primaryClass}>{busy ? "Saving…" : "Save review"}</button>
      <ReviewToast result={result} />
    </form>
  );
}
