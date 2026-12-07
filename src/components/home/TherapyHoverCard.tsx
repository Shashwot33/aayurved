"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import RevealItem from "@/components/layout/RevealItem";
import { DURATION, EASE, HOVER_INTENT_MS } from "@/lib/motion";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, X } from "lucide-react";
import ImageOrPlaceholder from "@/components/services/ImageOrPlaceholder";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import type { TherapyCardSummary } from "@/types/services";

const hoverQuery = "(hover: hover) and (pointer: fine)";
const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function subscribeToHover(callback: () => void) {
  const media = window.matchMedia(hoverQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getHoverSnapshot() {
  return window.matchMedia(hoverQuery).matches;
}

type Props = {
  therapies: readonly TherapyCardSummary[];
  packages: readonly TherapyCardSummary[];
};

export default function TherapyHoverCard({ therapies, packages }: Props) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [position, setPosition] = useState<{ slug: string; left: number; top: number } | null>(null);
  const canHover = useSyncExternalStore(subscribeToHover, getHoverSnapshot, () => false);
  const reduceMotion = useReducedMotion() ?? false;
  const triggerRefs = useRef(new Map<string, HTMLAnchorElement>());
  const cardRef = useRef<HTMLDivElement>(null);
  const touchPreview = useRef<string | null>(null);
  const intentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoveredSlug = useRef<string | null>(null);
  const ignoreFocusSlug = useRef<string | null>(null);
  const therapy = therapies.find(({ slug }) => slug === openSlug);
  const associatedPackage = packages.find(({ slug }) => slug === openSlug);
  const preview = associatedPackage ?? therapy;

  function clearCloseTimer() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  function clearIntent() {
    if (intentTimer.current) clearTimeout(intentTimer.current);
    intentTimer.current = null;
  }

  function open(slug: string) {
    clearIntent();
    clearCloseTimer();
    setOpenSlug(slug);
  }

  function closeWhenIdle(slug: string) {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => {
      const active = document.activeElement;
      const trigger = triggerRefs.current.get(slug);
      const card = cardRef.current;
      if (
        hoveredSlug.current === slug ||
        card?.matches(":hover") ||
        trigger?.contains(active) ||
        card?.contains(active)
      ) return;
      setOpenSlug((current) => current === slug ? null : current);
    }, 200);
  }

  useEffect(() => () => {
    clearIntent();
    clearCloseTimer();
  }, []);

  function dismiss(slug: string) {
    const trigger = triggerRefs.current.get(slug);
    if (trigger && document.activeElement !== trigger) {
      ignoreFocusSlug.current = slug;
      trigger.focus({ preventScroll: true });
    }
    setOpenSlug(null);
  }

  useEffect(() => {
    if (!openSlug) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      dismiss(openSlug);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [openSlug]);

  useLayoutEffect(() => {
    if (!openSlug) return;

    const trigger = triggerRefs.current.get(openSlug);
    const card = cardRef.current;
    if (!trigger || !card) return;

    const updatePosition = () => {
      const anchor = trigger.getBoundingClientRect();
      const cardWidth = card.offsetWidth;
      const cardHeight = card.offsetHeight;
      const margin = 12;
      const gap = 12;
      const roomRight = window.innerWidth - anchor.right - margin;
      const roomLeft = anchor.left - margin;
      const besideRow = canHover && Math.max(roomRight, roomLeft) >= cardWidth + gap;
      const left = besideRow
        ? roomRight >= cardWidth + gap ? anchor.right + gap : anchor.left - cardWidth - gap
        : Math.max(margin, Math.min(anchor.left, window.innerWidth - cardWidth - margin));
      const below = anchor.bottom + gap;
      const top = besideRow
        ? anchor.top + (anchor.height - cardHeight) / 2
        : below + cardHeight <= window.innerHeight - margin ? below : anchor.top - cardHeight - gap;
      const clampedTop = Math.max(margin, Math.min(top, window.innerHeight - cardHeight - margin));
      setPosition({ slug: openSlug, left, top: clampedTop });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [openSlug, preview, canHover]);

  const previewHref = associatedPackage
    ? `/services/packages/${associatedPackage.slug}`
    : `/services/therapies/${openSlug}`;
  const whatsappUrl = preview
    ? getWhatsAppUrl(
        `Namaste! I would like to inquire about ${preview.name} at Kanchan Ayurvedic Upachar Kendra.`,
      )
    : null;

  return (
    <>
      <ul className="mt-10 border-t border-border">
        {therapies.map((item) => {
          const packageItem = packages.find(({ slug }) => slug === item.slug);
          const href = packageItem
            ? `/services/packages/${packageItem.slug}`
            : `/services/therapies/${item.slug}`;
          const isOpen = openSlug === item.slug;

          return (
            <RevealItem key={item.slug} className="border-b border-border">
              <Link
                ref={(element) => {
                  if (element) triggerRefs.current.set(item.slug, element);
                  else triggerRefs.current.delete(item.slug);
                }}
                href={href}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                aria-controls={isOpen ? `therapy-preview-${item.slug}` : undefined}
                aria-describedby={isOpen ? `therapy-preview-${item.slug}-description` : undefined}
                onPointerEnter={(event) => {
                  if (!canHover || event.pointerType === "touch") return;
                  hoveredSlug.current = item.slug;
                  clearIntent();
                  clearCloseTimer();
                  if (openSlug) open(item.slug);
                  else intentTimer.current = setTimeout(() => open(item.slug), HOVER_INTENT_MS);
                }}
                onPointerDown={(event) => {
                  touchPreview.current = event.pointerType === "touch" && !isOpen ? item.slug : null;
                }}
                onPointerLeave={() => {
                  clearIntent();
                  if (hoveredSlug.current === item.slug) hoveredSlug.current = null;
                      closeWhenIdle(item.slug);
                }}
                onFocus={() => {
                  if (ignoreFocusSlug.current === item.slug) {
                    ignoreFocusSlug.current = null;
                    return;
                  }
                  open(item.slug);
                }}
                onBlur={(event) => {
                  if (event.relatedTarget instanceof Node && cardRef.current?.contains(event.relatedTarget)) return;
                  closeWhenIdle(item.slug);
                }}
                onClick={(event) => {
                  if (touchPreview.current === item.slug && event.detail > 0) {
                    touchPreview.current = null;
                    event.preventDefault();
                    open(item.slug);
                  }
                }}
                className={`group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 rounded-sm border-l-2 px-2 py-6 motion-safe:transition-colors motion-safe:duration-100 hover:border-accent hover:bg-surface sm:px-4 ${isOpen ? "border-accent bg-surface" : "border-transparent"} ${focusRing}`}
              >
                <span className="font-heading text-2xl font-semibold text-primary transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 sm:text-3xl">
                  {item.name}
                </span>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-accent-strong motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
                <span className="flex basis-full items-center gap-3 lg:hidden">
                  <ImageOrPlaceholder
                    src={item.image}
                    alt=""
                    sizes="64px"
                    className="h-12 w-16 shrink-0 rounded-sm"
                  />
                  <span className="line-clamp-1 font-body text-xs leading-relaxed text-muted">
                    {item.shortDescription}
                  </span>
                </span>
              </Link>
            </RevealItem>
          );
        })}
      </ul>

      {preview && typeof document !== "undefined" && createPortal(
          <motion.div
            key={preview.slug}
            id={`therapy-preview-${preview.slug}`}
            ref={cardRef}
            role="dialog"
            aria-labelledby={`therapy-preview-${preview.slug}-title`}
            aria-describedby={`therapy-preview-${preview.slug}-description`}
            initial={reduceMotion ? false : { opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reduceMotion ? 0 : DURATION.fast, ease: EASE }}
            onPointerEnter={clearCloseTimer}
            onPointerLeave={() => closeWhenIdle(preview.slug)}
            onFocus={() => clearCloseTimer()}
            onBlur={(event) => {
              const next = event.relatedTarget;
              if (next instanceof Node && (
                cardRef.current?.contains(next) ||
                triggerRefs.current.get(preview.slug)?.contains(next)
              )) return;
              closeWhenIdle(preview.slug);
            }}
            style={position?.slug === preview.slug ? { left: position.left, top: position.top } : {
              left: 12,
              top: 12,
              visibility: "hidden",
            }}
            className="fixed z-30 max-h-[calc(100dvh-1.5rem)] w-[min(28rem,calc(100vw-1.5rem))] overflow-y-auto rounded-lg border border-border bg-surface p-3 shadow-xl"
          >
            <div className="relative rounded-md border border-accent/60 p-4">
              <button
                type="button"
                onClick={() => dismiss(preview.slug)}
                aria-label={`Close ${preview.name} preview`}
                className={`absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-primary ${focusRing}`}
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>

              <div className="flex gap-3 pr-7 sm:gap-4 sm:pr-9">
                <ImageOrPlaceholder
                  src={preview.image}
                  alt={preview.imageAlt}
                  sizes="(min-width: 640px) 112px, 64px"
                  className="h-16 w-16 shrink-0 rounded-md sm:h-28 sm:w-28"
                />
                <div className="min-w-0">
                  <h3
                    id={`therapy-preview-${preview.slug}-title`}
                    className="font-heading text-xl font-semibold leading-tight text-primary sm:text-2xl"
                  >
                    {preview.name}
                  </h3>
                  <p
                    id={`therapy-preview-${preview.slug}-description`}
                    className="mt-2 line-clamp-3 font-body text-xs leading-relaxed text-muted sm:text-sm"
                  >
                    {preview.hook && <span className="mb-1 block font-semibold text-primary">{preview.hook}</span>}
                    {preview.shortDescription}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <Link
                  href={previewHref}
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 font-body text-xs font-semibold text-background transition-opacity hover:opacity-90 sm:text-sm ${focusRing}`}
                >
                  View details <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-11 items-center justify-center rounded-full border border-primary px-4 font-body text-xs font-semibold text-primary transition-colors hover:bg-background sm:text-sm ${focusRing}`}
                  >
                    Get this Package
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                ) : (
                  <span aria-disabled="true" className="inline-flex min-h-11 items-center justify-center rounded-full border border-border px-4 font-body text-xs font-semibold text-muted sm:text-sm">
                    Get this Package
                  </span>
                )}
              </div>
            </div>
          </motion.div>,
        document.body,
      )}
    </>
  );
}
