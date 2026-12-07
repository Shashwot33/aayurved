"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import ImageOrPlaceholder from "./ImageOrPlaceholder";

export type DialOption = {
  href: string;
  name: string;
  image: string | null;
  description: string;
  relationship: string;
};

const stepDistance = 34;

export default function RecommendationDial({ options, related }: {
  options: readonly DialOption[];
  related: boolean;
}) {
  const [position, setPosition] = useState(0);
  const gesture = useRef<{ pointer: number; x: number; start: number; dragged: boolean } | null>(null);
  const suppressClick = useRef(false);
  const heading = useId();
  const count = options.length;
  if (!count) return null;

  const activeIndex = ((position % count) + count) % count;
  const active = options[activeIndex];
  const rotation = position * -360 / count;

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current || current.pointer !== event.pointerId || count < 2) return;
    const distance = event.clientX - current.x;
    if (Math.abs(distance) < 12 && !current.dragged) return;
    if (!current.dragged) {
      event.currentTarget.setPointerCapture(event.pointerId);
      current.dragged = true;
      suppressClick.current = true;
    }
    setPosition(current.start - Math.round(distance / stepDistance));
  }

  return (
    <section aria-labelledby={heading} className="min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <h2 id={heading} className="font-heading text-3xl text-primary">
        {related ? "Related services and treatment plans" : "Other services to explore"}
      </h2>
      {count > 1 && <p className="mt-1 text-sm text-muted">Drag the dial, tap a photo, or use the arrows.</p>}
      <div className="relative mx-auto my-4 aspect-square w-full max-w-52 touch-pan-y select-none rounded-full border border-accent/55 bg-background"
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          suppressClick.current = false;
          gesture.current = { pointer: event.pointerId, x: event.clientX, start: position, dragged: false };
        }}
        onPointerMove={movePointer}
        onPointerLeave={() => { if (!gesture.current?.dragged) gesture.current = null; }}
        onPointerUp={() => { gesture.current = null; }}
        onPointerCancel={() => { gesture.current = null; suppressClick.current = false; }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          setPosition((value) => value + (event.key === "ArrowRight" ? 1 : -1));
        }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-[14%] rounded-full border border-dashed border-accent/60" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-[33%] grid place-items-center rounded-full border border-border bg-surface text-sm font-semibold text-primary">
          {activeIndex + 1} / {count}
        </div>
        <div className="absolute inset-0 rounded-full motion-safe:transition-transform motion-safe:duration-300" style={{ rotate: `${rotation}deg` }}>
          {options.map((item, index) => {
            const angle = Math.PI * 2 * index / count - Math.PI / 2;
            return (
              <button key={item.href} type="button" aria-label={item.name} aria-pressed={index === activeIndex}
                onClick={(event) => {
                  if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return; }
                  setPosition((value) => {
                    const offset = index - ((value % count) + count) % count;
                    return value + offset - Math.round(offset / count) * count;
                  });
                }}
                className={`absolute size-12 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-2 motion-safe:transition-transform motion-safe:duration-300 ${index === activeIndex ? "border-accent shadow-sm ring-2 ring-accent/50" : "border-surface"}`}
                style={{ left: `${50 + 34 * Math.cos(angle)}%`, top: `${50 + 34 * Math.sin(angle)}%`, rotate: `${-rotation}deg` }}>
                <div className="pointer-events-none h-full w-full">
                  <ImageOrPlaceholder src={item.image} alt="" sizes="48px" className="h-full w-full" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2">
        <button type="button" disabled={count < 2} onClick={() => setPosition((value) => value - 1)} aria-label="Previous recommendation" className="grid size-11 place-items-center rounded-full border border-border disabled:opacity-35">
          <ArrowLeft className="size-4" aria-hidden="true" />
        </button>
        <div aria-live="polite" aria-atomic="true" className="text-center">
          <p className="break-words font-heading text-xl leading-tight text-primary">{active.name}</p>
          <p className="mt-1 text-xs font-semibold text-accent-strong">{active.relationship}</p>
        </div>
        <button type="button" disabled={count < 2} onClick={() => setPosition((value) => value + 1)} aria-label="Next recommendation" className="grid size-11 place-items-center rounded-full border border-border disabled:opacity-35">
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
      <Link href={active.href} key={active.href} className="group mt-3 block overflow-hidden rounded-lg border border-border bg-background hover:border-accent">
        <ImageOrPlaceholder src={active.image} alt="" sizes="(min-width: 1024px) 320px, (min-width: 640px) 525px, 85vw" className="aspect-[16/8] w-full" />
        <span className="block p-3">
          <span className="block text-sm text-muted">{active.description}</span>
          <span className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-primary">View details <ArrowRight className="size-4" aria-hidden="true" /></span>
        </span>
      </Link>
      <Link href="/contact" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline">Ask about combining services</Link>
    </section>
  );
}
