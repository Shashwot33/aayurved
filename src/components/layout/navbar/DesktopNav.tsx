"use client";

import { DURATION, EASE, PRESS_SCALE } from "@/lib/motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import ServicesDropdown from "./ServicesDropdown";
import { homeHref, type NavDropdown, type NavItem, type NavLink } from "./navData";

// Home matches only the landing page. Other section links do not mark a route active.
function isActive(pathname: string, href: string): boolean {
  if (href === homeHref) return pathname === "/";
  if (href.includes("#")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isDropdownActive(pathname: string, dropdown: NavDropdown): boolean {
  return dropdown.items.some((item) => isActive(pathname, item.href));
}

const itemBase =
  "relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-body text-sm font-medium tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

const itemState = (active: boolean) =>
  active
    ? "bg-primary text-primary-foreground focus-visible:outline-offset-4"
    : "text-foreground hover:text-primary";

const MotionLink = motion.create(Link);

function DesktopLink({ item, pathname }: { item: NavLink; pathname: string }) {
  const active = isActive(pathname, item.href);
  const reduceMotion = useReducedMotion() ?? false;
  const NavAnchor = item.href === homeHref ? motion.a : MotionLink;
  return (
    <NavAnchor
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={item.ariaLabel}
      whileTap={reduceMotion ? undefined : { scale: PRESS_SCALE }}
      className={`${itemBase} ${itemState(active)}`}
    >
      {item.label}
      {active && <motion.span aria-hidden="true" layoutId={reduceMotion ? undefined : "active-nav-underline"}
        transition={{ duration: reduceMotion ? 0 : DURATION.underline, ease: EASE }}
        className="absolute inset-x-2 -bottom-1 h-0.5 bg-accent" />}
    </NavAnchor>
  );
}

export default function DesktopNav({ primaryNav }: { primaryNav: readonly NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary" className="hidden lg:block">
      <ul className="flex items-center gap-2 xl:gap-4">
        {primaryNav.map((item) => (
          <li key={item.type === "dropdown" ? item.id : item.href}>
            {item.type === "dropdown" ? (
              <ServicesDropdown
                dropdown={item}
                active={isDropdownActive(pathname, item)}
              />
            ) : (
              <DesktopLink item={item} pathname={pathname} />
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
