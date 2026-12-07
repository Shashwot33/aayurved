"use client";

import { DURATION, EASE, PRESS_SCALE } from "@/lib/motion";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, MessageCircle, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import { contact } from "@/lib/contact";
import ClinicHeaderBar from "./ClinicHeaderBar";
import DesktopNav from "./DesktopNav";
import { homeHref, type NavItem } from "./navData";
const MotionLink = motion.create(Link);

const iconButton =
  "inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors enabled:hover:bg-surface enabled:hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-40";

export default function Navbar({ primaryNav }: { primaryNav: readonly NavItem[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const whatsappUrl = getWhatsAppUrl();
  const mobileLinks = primaryNav.flatMap((item) =>
    item.type === "dropdown" ? item.items : [item],
  );

  useEffect(() => {
    if (!menuOpen) return;

    firstLinkRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    }

    const desktop = window.matchMedia("(min-width: 64rem)");
    function handleBreakpoint(event: MediaQueryListEvent) {
      if (event.matches) setMenuOpen(false);
    }

    desktop.addEventListener("change", handleBreakpoint);
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      desktop.removeEventListener("change", handleBreakpoint);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  return (
    <header
      ref={headerRef}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setMenuOpen(false);
        }
      }}
      className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm"
    >
      <ClinicHeaderBar />
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-6 sm:px-8 lg:h-[4.5rem] lg:px-10">
        <motion.a
          href={homeHref}
          aria-label="Kanchan Ayurvedic Upachar Kendra, home"
          onClick={() => setMenuOpen(false)}
          whileTap={reduceMotion ? undefined : { scale: PRESS_SCALE }}
          className="inline-flex min-w-0 shrink-0 items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <Image
            src="/images/kanchan-logo.png"
            alt=""
            width={44}
            height={44}
            className="h-10 w-10 shrink-0 rounded-full bg-background object-contain lg:h-11 lg:w-11"
          />
          <span className="flex flex-col whitespace-nowrap leading-none">
            <span className="font-heading text-xl font-semibold tracking-[0.12em] text-primary sm:text-[1.5rem]">
              KANCHAN
            </span>
            <span className="mt-1 font-body text-[0.5rem] font-medium uppercase tracking-[0.1em] text-foreground/70 sm:text-[0.5625rem] sm:tracking-[0.14em]">
              Ayurvedic Upachar Kendra
            </span>
          </span>
        </motion.a>

        <DesktopNav primaryNav={primaryNav} />

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 lg:gap-3">
          <motion.a
            href={whatsappUrl ?? "/contact"}
            target={whatsappUrl ? "_blank" : undefined}
            rel={whatsappUrl ? "noopener noreferrer" : undefined}
            aria-label={`Contact ${contact.centreName}`}
            whileTap={reduceMotion ? undefined : { scale: PRESS_SCALE }}
            className="hidden h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-background hover:opacity-90 sm:inline-flex"
          >
            <MessageCircle aria-hidden="true" className="h-5 w-5" />
            <span className="hidden sm:inline">
              {whatsappUrl ? "Book Appointment" : "Inquire"}
            </span>
            {whatsappUrl && <span className="sr-only">(opens in a new tab)</span>}
          </motion.a>
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className={`nav-dropdown-trigger ${iconButton} lg:hidden`}
          >
            <span className="relative grid size-5 place-items-center" aria-hidden="true">
              <motion.span className="col-start-1 row-start-1" initial={false} animate={{ opacity: menuOpen ? 0 : 1 }}
                transition={{ duration: reduceMotion ? 0 : DURATION.fast }}>
                <Menu className="size-5" strokeWidth={1.75} />
              </motion.span>
              <motion.span className="col-start-1 row-start-1" initial={false} animate={{ opacity: menuOpen ? 1 : 0 }}
                transition={{ duration: reduceMotion ? 0 : DURATION.fast }}>
                <X className="size-5" strokeWidth={1.75} />
              </motion.span>
            </span>
          </button>
        </div>
      </div>
      <div aria-hidden="true" className="h-[3px] bg-linear-to-r from-accent-strong via-accent to-accent-strong" />

      <AnimatePresence initial={false}>
        {menuOpen && (
        <motion.nav
          id="mobile-navigation"
          key="mobile-navigation"
          aria-label="Mobile navigation"
          aria-hidden={!menuOpen}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: reduceMotion ? 0 : DURATION.fast, ease: EASE }}
          className="max-h-[calc(100dvh-8.5rem)] overflow-y-auto border-t border-border bg-background px-5 pb-6 pt-3 sm:px-8 lg:hidden"
        >
          <ul className="mx-auto flex max-w-7xl flex-col">
            {mobileLinks.map((item, index) => {
              const isHome = item.href === homeHref;
              const NavAnchor = isHome ? motion.a : MotionLink;
              const active =
                isHome
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <motion.li
                  key={item.href}
                  initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduceMotion ? 0 : DURATION.fast, delay: reduceMotion ? 0 : Math.min(index, 8) * 0.05 }}
                  className="border-b border-border"
                >
                  {item.group && item.group !== mobileLinks[index - 1]?.group && (
                    <p className="pt-4 font-body text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-accent-strong">
                      {item.group}
                    </p>
                  )}
                  <NavAnchor
                    ref={index === 0 ? firstLinkRef : undefined}
                    href={isHome ? "/" : item.href}
                    onClick={(event) => {
                      setMenuOpen(false);
                      if (isHome && pathname === "/" && event.button === 0 &&
                          !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                        event.preventDefault();
                        window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" });
                      }
                    }}
                    aria-current={active ? "page" : undefined}
                    whileTap={reduceMotion ? undefined : { scale: PRESS_SCALE }}
                    className="block rounded-sm py-4 font-body text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {item.label}
                  </NavAnchor>
                </motion.li>
              );
            })}
          </ul>
          <motion.a
            href={whatsappUrl ?? "/contact"}
            target={whatsappUrl ? "_blank" : undefined}
            rel={whatsappUrl ? "noopener noreferrer" : undefined}
            onClick={() => setMenuOpen(false)}
            whileTap={reduceMotion ? undefined : { scale: PRESS_SCALE }}
            className="mx-auto mt-5 flex min-h-12 max-w-7xl items-center justify-center gap-2 rounded-full bg-primary px-6 font-body text-sm font-semibold text-background"
          >
            <MessageCircle aria-hidden="true" className="h-4 w-4" />
            {whatsappUrl ? "WhatsApp the centre" : "Contact the centre"}
            {whatsappUrl && <span className="sr-only">(opens in a new tab)</span>}
          </motion.a>
        </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

