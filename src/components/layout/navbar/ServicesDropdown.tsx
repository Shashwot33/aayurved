"use client";

import { DURATION, EASE, PRESS_SCALE } from "@/lib/motion";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { ChevronDown } from "lucide-react";
import type { NavDropdown, NavLink } from "./navData";

type DropdownProps = {
  dropdown: NavDropdown;
  /** Highlights the trigger when the current route belongs to this dropdown. */
  active?: boolean;
};

type PanelProps = {
  id: string;
  label: string;
  items: readonly NavLink[];
  reduceMotion: boolean;
  duration: number;
  onSelect: () => void;
};

const triggerBase =
  "nav-dropdown-trigger relative inline-flex items-center gap-1.5 rounded-sm px-1 py-2 font-body text-sm font-medium tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

const linkClass =
  "block rounded-sm px-4 py-2.5 font-body text-sm text-foreground transition-colors hover:bg-background hover:text-primary focus-visible:bg-background focus-visible:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

// Rendered as the direct child of AnimatePresence. useIsPresent() turns false as
// soon as the exit animation starts, so the panel becomes inert (unfocusable and
// hidden from assistive tech) while it fades out.
function DropdownPanel({
  id,
  label,
  items,
  reduceMotion,
  duration,
  onSelect,
}: PanelProps) {
  const isPresent = useIsPresent();

  return (
    <motion.div
      id={id}
      role="group"
      aria-label={label}
      inert={!isPresent}
      initial={reduceMotion ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
      transition={{ duration, ease: EASE }}
      className="absolute left-1/2 top-full z-50 mt-3 w-[min(48rem,calc(100vw-2rem))] -translate-x-1/2 rounded-lg border border-border bg-surface p-4"
    >
      {(() => {
        const groups = items.reduce<{ label: string; links: NavLink[] }[]>((result, item) => {
          const label = item.group ?? "More";
          const group = result.find((entry) => entry.label === label);
          if (group) group.links.push(item);
          else result.push({ label, links: [item] });
          return result;
        }, []);
        return (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => (
              <section key={group.label} aria-label={group.label}>
                <h3 className="mb-2 border-b border-border px-4 pb-2 font-body text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-accent-strong">
                  {group.label}
                </h3>
                <ul>
                  {group.links.map((item, index) => (
                    <motion.li
                      key={item.href}
                      initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration, delay: reduceMotion ? 0 : index * 0.05 }}
                    >
                      <Link
                        href={item.href}
                        aria-label={item.ariaLabel}
                        onClick={onSelect}
                        className={linkClass}
                      >
                        {item.label}
                      </Link>
                    </motion.li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        );
      })()}
    </motion.div>
  );
}

export default function ServicesDropdown({ dropdown, active = false }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const panelId = useId();

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        // Outside click: do not steal focus from whatever the user clicked.
        close(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // Restore focus to the trigger only if focus is currently inside this dropdown.
      const focusInside = containerRef.current?.contains(document.activeElement) ?? false;
      close(focusInside);
    }

    // Close when keyboard focus leaves the dropdown (Tab / Shift+Tab past the ends).
    function onFocusIn(event: FocusEvent) {
      if (!containerRef.current?.contains(event.target as Node)) close(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open, close]);

  const duration = reduceMotion ? 0 : DURATION.fast;

  return (
    <div ref={containerRef} className="relative">
      <motion.button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={dropdown.ariaLabel}
        onClick={() => setOpen((value) => !value)}
        whileTap={reduceMotion ? undefined : { scale: PRESS_SCALE }}
        className={`${triggerBase} ${
          active || open
            ? "text-primary"
            : "text-foreground hover:text-primary"
        }`}
      >
        {dropdown.label}
        <span aria-hidden="true" className="inline-flex">
          <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
        </span>
        {(active || open) && (
          <motion.span
            layoutId={reduceMotion ? undefined : "active-nav-underline"}
            aria-hidden="true"
            transition={{ duration: reduceMotion ? 0 : DURATION.underline, ease: EASE }}
            className="absolute inset-x-1 -bottom-1 h-0.5 bg-accent"
          />
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <DropdownPanel
            id={panelId}
            label={dropdown.ariaLabel ?? dropdown.label}
            items={dropdown.items}
            reduceMotion={reduceMotion}
            duration={duration}
            onSelect={() => close(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
