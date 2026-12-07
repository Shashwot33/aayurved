"use client";

import BreathingRing from "@/components/motion/BreathingRing";
import Reveal from "@/components/motion/Reveal";
import { DURATION, EASE } from "@/lib/motion";

import { ChevronLeft, ChevronRight, Leaf, Play, Star, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { reviewsBannerImage } from "@/data/images";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

type PublicReview = {
  id: string;
  type: "video" | "text";
  title: string | null;
  customerName: string | null;
  caption: string | null;
  body: string | null;
  rating: number | null;
  createdAt: string;
  portrait: boolean;
  embed: string | null;
  videoUrl: string | null;
  posterUrl: string | null;
};

const filters = ["All", "Video", "Text"] as const;
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export default function ReviewGallery({ reviews, compact = false }: { reviews: PublicReview[]; compact?: boolean }) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [active, setActive] = useState<PublicReview | null>(null);
  const track = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const shown = reviews.filter((review) => filter === "All" || filter.toLowerCase() === review.type);

  useEffect(() => {
    if (active && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [active]);

  function onClose() {
    player.current?.pause();
    setActive(null);
    trigger.current?.focus();
  }

  function selectTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys: Record<string, number> = {
      ArrowLeft: (index + filters.length - 1) % filters.length,
      ArrowRight: (index + 1) % filters.length,
      Home: 0,
      End: filters.length - 1,
    };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const next = keys[event.key];
    setFilter(filters[next]);
    document.getElementById("review-tab-" + filters[next])?.focus();
  }

  return (
    <>
      {!compact && <div role="tablist" aria-label="Review type" className="mt-8 flex flex-wrap gap-2">
        {filters.map((tab, index) => <button key={tab} type="button" role="tab"
          id={"review-tab-" + tab} aria-controls="review-panel" aria-selected={filter === tab}
          tabIndex={filter === tab ? 0 : -1} onKeyDown={(event) => selectTab(event, index)}
          onClick={() => setFilter(tab)}
          className={`min-h-11 rounded-full border border-primary px-5 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring ${filter === tab ? "bg-primary text-primary-foreground" : "text-primary"}`}>
          {tab}
        </button>)}
      </div>}
      {compact && shown.length > 1 && <div className="mt-5 flex justify-end gap-2">
        {([-1, 1] as const).map((direction) => <button key={direction} type="button"
          aria-label={direction < 0 ? "Previous reviews" : "Next reviews"}
          onClick={() => track.current?.scrollBy({ left: direction * Math.min(track.current.clientWidth, 440), behavior: reduced ? "instant" : "smooth" })}
          className="grid size-11 place-items-center rounded-full border border-primary text-primary focus-visible:ring-2 focus-visible:ring-ring">
          {direction < 0 ? <ChevronLeft aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
        </button>)}
      </div>}
      <div role={compact ? undefined : "tabpanel"} id={compact ? undefined : "review-panel"} aria-labelledby={compact ? undefined : "review-tab-" + filter} className="mt-6">
        {shown.length ? (
          <ul ref={track} className={compact ? "grid auto-cols-[min(85%,22rem)] grid-flow-col gap-5 overflow-x-auto overscroll-x-contain pb-4 snap-x snap-mandatory" : "grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-3"}>
            {shown.map((review, index) => (
              <Reveal as="li" key={review.id} index={index}
                className="min-w-0 snap-start rounded-lg border border-border bg-surface p-3 transition-[border-color,box-shadow] duration-500 hover:border-accent hover:shadow-lg">
                <article className="overflow-hidden rounded-md border border-accent/60">
                  {review.type === "video" && (
                    <button type="button" aria-label={`Play ${review.title || review.customerName || "guest video review"}`}
                      onClick={(event) => { trigger.current = event.currentTarget; setActive(review); }}
                      className={`group relative grid w-full place-items-center overflow-hidden bg-secondary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aspect-[9/16]`}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- Review storage can supply configured delivery hosts. */}
                      <img src={review.posterUrl ?? reviewsBannerImage} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105" />
                      <span className="relative grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Play className="size-5" aria-hidden="true" />
                      </span>
                    </button>
                  )}
                  <div className="space-y-3 p-5 break-words">
                    {review.title && <h2 className="font-heading text-2xl font-semibold text-primary">{review.title}</h2>}
                    {review.rating !== null && <div className="flex gap-1 text-accent-strong" role="img"
                      aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, index) => <Star key={index} aria-hidden="true"
                        className={index < review.rating! ? "size-4 fill-current" : "size-4"} />)}
                    </div>}
                    {review.body && <blockquote className="whitespace-pre-line">“{review.body}”</blockquote>}
                    {review.caption && <p className="text-sm text-muted">{review.caption}</p>}
                    <footer className="text-sm text-muted">
                      {review.customerName && <p className="font-semibold text-primary">{review.customerName}</p>}
                      {review.type === "text" && <time dateTime={review.createdAt}>{dateFormat.format(new Date(review.createdAt))}</time>}
                    </footer>
                  </div>
                </article>
              </Reveal>
            ))}
          </ul>
        ) : (
          <div className="rounded-lg border border-border bg-surface p-3">
            <div className="flex min-h-56 flex-col items-center justify-center rounded-md border border-accent/60 p-6 text-center">
              {!compact && reviews.length === 0 ? <BreathingRing /> : <Leaf className="size-10 text-accent" aria-hidden="true" strokeWidth={1} />}
              <h2 className="mt-4 font-heading text-3xl font-semibold text-primary">
                {reviews.length ? `No ${filter.toLowerCase()} reviews yet` : "Guest stories are on their way"}
              </h2>
              {reviews.length === 0 && <p className="mt-2 text-sm text-muted">Check back for video and written reviews from our guests.</p>}
            </div>
          </div>
        )}
      </div>
      {active && (
        <dialog ref={dialog} aria-label={active.title || "Guest video review"} onClose={onClose}
          onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
          className="m-auto max-h-[95dvh] w-[calc(100%-2rem)] max-w-3xl overflow-auto rounded-lg bg-transparent p-0 backdrop:bg-foreground/80">
          <motion.div initial={reduced ? false : { opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: reduced ? 0 : DURATION.fast, ease: EASE }} className="rounded-lg border border-border bg-surface p-3">
            <div className="flex items-center justify-between gap-3 border-b border-border px-2 pb-2">
              <h2 className="font-heading text-2xl font-semibold text-primary">{active.title || "Guest video review"}</h2>
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Close video"
                className="grid size-11 shrink-0 place-items-center rounded-full border border-primary text-primary focus-visible:ring-2 focus-visible:ring-ring">
                <X className="size-5" />
              </button>
            </div>
            {active.embed ? (
              <iframe title={active.title || "Guest video review"} src={active.embed}
                referrerPolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture; encrypted-media"
                allowFullScreen className="mt-3 aspect-video w-full rounded-md" />
            ) : (
              <video ref={player} controls playsInline preload="metadata" src={active.videoUrl ?? undefined}
                poster={active.posterUrl ?? undefined} aria-label={active.title || "Guest video review"}
                className="mx-auto mt-3 max-h-[75dvh] w-full rounded-md bg-primary object-contain" />
            )}
          </motion.div>
        </dialog>
      )}
    </>
  );
}
