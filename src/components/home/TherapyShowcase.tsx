"use client";

import LineReveal from "@/components/motion/LineReveal";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import {
  motion,
  useMotionValueEvent,
  type MotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import type { TherapyCardSummary } from "@/types/services";
import ImageOrPlaceholder from "@/components/services/ImageOrPlaceholder";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
const scrollQuery = "(min-width: 1024px) and (min-height: 680px) and (pointer: fine)";
const MotionLink = motion.create(Link);

function subscribeToScrollLayout(callback: () => void) {
  const media = window.matchMedia(scrollQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getScrollLayoutSnapshot() {
  return window.matchMedia(scrollQuery).matches;
}

function TherapyCard({
  therapy,
  index,
  progress,
  count,
  width = "w-[min(280px,100%)] sm:w-[310px]",
}: {
  therapy: TherapyCardSummary;
  index: number;
  progress: MotionValue<number> | null;
  count: number;
  width?: string;
}) {
  const focus = useTransform(() => Math.min(1, Math.abs((progress?.get() ?? 0) * (count - 1) - index) / 3));
  const scale = useTransform(focus, [0, 1], [1, 0.86]);
  const opacity = useTransform(focus, [0, 1], [1, 0.6]);
  return (
    <MotionLink
      data-therapy-card
      href={`/services/therapies/${therapy.slug}`}
      style={progress ? { scale, opacity } : undefined}
      className={`group ${width} flex-none overflow-hidden rounded-xl border border-border bg-surface shadow-sm hover:shadow-xl ${focusRing}`}
    >
      <div className="relative">
        <ImageOrPlaceholder
          src={therapy.image}
          alt={therapy.imageAlt}
          sizes="(min-width: 1024px) 310px, 85vw"
          className="aspect-[4/5] w-full"
        />
        <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 font-body text-xs font-semibold uppercase tracking-wide text-primary">
          {therapy.category}
        </span>
      </div>
      <div className="flex min-h-32 items-end justify-between gap-3 p-6">
        <div>
          <h3 className="font-heading text-[1.7rem] font-semibold leading-tight text-primary">
            {therapy.name}
          </h3>
          <p className="mt-2 line-clamp-2 font-body text-sm leading-relaxed text-muted">
            {therapy.hook ?? therapy.shortDescription}
          </p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 transition-colors group-hover:bg-primary group-hover:text-background">
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </span>
      </div>
      <span className="sr-only">Treatment {index + 1}</span>
    </MotionLink>
  );
}

export default function TherapyShowcase({
  therapies,
}: {
  therapies: readonly TherapyCardSummary[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const nativeTrackRef = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const reduceMotion = useReducedMotion() ?? false;
  const wideEnough = useSyncExternalStore(
    subscribeToScrollLayout,
    getScrollLayoutSnapshot,
    () => false,
  );
  const scrollDriven = wideEnough && !reduceMotion;
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const x = useTransform(scrollYProgress, [0, 1], [0, -travel]);

  useEffect(() => {
    if (!scrollDriven) return;
    const track = trackRef.current;
    const viewport = sectionRef.current?.querySelector<HTMLElement>("[data-track-viewport]");
    if (!track || !viewport) return;

    const measure = () => {
      const style = window.getComputedStyle(viewport);
      const horizontalPadding =
        Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight);
      const contentWidth = viewport.clientWidth - horizontalPadding;
      const distance = Math.max(0, track.scrollWidth - contentWidth);
      setTravel(distance);
    };
    const frame = window.requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(viewport);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [scrollDriven, therapies.length]);

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    if (scrollDriven) setActiveIndex(Math.round(progress * Math.max(0, therapies.length - 1)));
  });

  function scroll(direction: -1 | 1) {
    const next = Math.max(0, Math.min(therapies.length - 1, activeIndex + direction));
    if (scrollDriven && sectionRef.current) {
      const sectionTop =
        sectionRef.current.getBoundingClientRect().top + window.scrollY;
      const progress = next / Math.max(1, therapies.length - 1);
      window.scrollTo({
        top: sectionTop + progress * Math.max(0, travel),
        behavior: reduceMotion ? "instant" : "smooth",
      });
      return;
    }

    const track = nativeTrackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-therapy-card]");
    const distance = card ? card.offsetWidth + 20 : 320;
    track.scrollBy({
      left: direction * distance,
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }

  function updateNativeIndex() {
    const track = nativeTrackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-therapy-card]");
    const distance = card ? card.offsetWidth + 20 : 320;
    setActiveIndex(Math.max(0, Math.min(therapies.length - 1, Math.round(track.scrollLeft / distance))));
  }

  const heading = (
    <div className="flex flex-wrap items-end justify-between gap-8">
      <div className="max-w-2xl">
        <p className="flex items-center gap-4 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          <span className="h-px w-10 bg-accent" aria-hidden="true" />
          Discover the Experience
        </p>
        <LineReveal id="therapy-showcase-heading" lines={["A Closer Look at Our Therapies"]}
          className="mt-5 font-heading text-4xl leading-tight text-primary sm:text-5xl" />
        <p className="mt-4 max-w-xl font-body text-sm leading-relaxed text-muted sm:text-base">
          Explore our treatment offerings and learn what to discuss with the practitioner before booking.
        </p>
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Show previous therapy"
          disabled={activeIndex === 0}
          className={`flex h-12 w-12 items-center justify-center rounded-full border border-primary/25 transition-colors hover:bg-primary hover:text-background disabled:opacity-40 ${focusRing}`}
        >
          <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Show next therapy"
          disabled={activeIndex >= therapies.length - 1}
          className={`flex h-12 w-12 items-center justify-center rounded-full border border-primary/25 transition-colors hover:bg-primary hover:text-background disabled:opacity-40 ${focusRing}`}
        >
          <ArrowRight aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby="therapy-showcase-heading"
      className="border-y border-border bg-secondary/40 py-10 text-primary sm:py-12"
      style={scrollDriven ? { height: `calc(100vh + ${travel}px)` } : undefined}
    >
      {scrollDriven ? (
        <div className="sticky top-[4.5rem] flex h-[calc(100vh-4.5rem)] flex-col justify-center overflow-hidden">
          <div className="mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-10">
            {heading}
            <p className="mt-4 font-body text-xs font-semibold tracking-wide text-muted" aria-live="polite">
              {String(activeIndex + 1).padStart(2, "0")} / {String(therapies.length).padStart(2, "0")}
            </p>
          </div>
          <div data-track-viewport className="mx-auto mt-6 w-full max-w-7xl overflow-hidden px-6 sm:px-8 lg:px-10">
            <motion.div ref={trackRef} style={{ x }} className="flex w-max gap-5 py-2">
              {therapies.map((therapy, index) => (
                <TherapyCard key={therapy.slug} therapy={therapy} index={index} count={therapies.length} progress={scrollYProgress} />
              ))}
            </motion.div>
            <div className="mt-4 h-px w-full bg-border">
              <motion.div
                className="h-px origin-left bg-accent"
                style={{ scaleX: scrollYProgress }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-10">
          {heading}
          <div
            ref={nativeTrackRef}
            role="region"
            aria-label="Therapy showcase"
            tabIndex={0}
            onScroll={updateNativeIndex}
            className="relative mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-5 outline-none focus-visible:ring-2 focus-visible:ring-primary"
            style={{ scrollbarWidth: "thin" }}
          >
            {therapies.map((therapy, index) => (
              <TherapyCard
                key={therapy.slug}
                therapy={therapy}
                index={index}
                count={therapies.length} progress={null}
                width="w-[min(280px,85vw)] flex-none snap-start sm:w-[310px]"
              />
            ))}
          </div>
          <div className="mt-1 h-px w-full bg-border">
            <div
              className="h-px bg-accent transition-[width]"
              style={{ width: `${((activeIndex + 1) / Math.max(1, therapies.length)) * 100}%` }}
            />
          </div>
          <p className="mt-4 font-body text-xs text-muted">
            {String(activeIndex + 1).padStart(2, "0")} / {String(therapies.length).padStart(2, "0")}
          </p>
        </div>
      )}
    </section>
  );
}
