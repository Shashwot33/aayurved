"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { DURATION, EASE, STAGGER, TRAVEL, VIEWPORT } from "@/lib/motion";

const elements = { div: motion.div, li: motion.li, h2: motion.h2 };

export default function Reveal({ children, className, as = "div", index = 0, id }: {
  children: ReactNode; className?: string; as?: keyof typeof elements; index?: number; id?: string;
}) {
  const reduced = useReducedMotion();
  const Element = elements[as];
  return <Element id={id} className={className} initial={false}
    whileInView={reduced ? undefined : { opacity: [0, 1], y: [TRAVEL, 0] }}
    transition={{ duration: DURATION.reveal, ease: EASE, delay: Math.min(index, 4) * STAGGER }} viewport={VIEWPORT}>
    {children}
  </Element>;
}
