"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Leaf } from "lucide-react";
import { EASE } from "@/lib/motion";

export default function BreathingRing() {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { amount: 0.25 });
  const reduced = useReducedMotion();
  return <span ref={ref} aria-hidden="true" className="relative grid size-14 shrink-0 place-items-center">
    {[0, 1, 2].map((ring) => <motion.span key={ring} initial={false}
      className="pointer-events-none absolute rounded-full border border-accent/60"
      style={{ inset: ring * 4 }}
      animate={visible && !reduced ? { scale: [0.88, 1.08, 0.88], opacity: [0.95, 0.3, 0.95] } : { scale: 1, opacity: 0.6 }}
      transition={visible && !reduced ? { duration: 6, repeat: Infinity, delay: ring * 1.5, ease: EASE } : { duration: 0 }} />)}
    <Leaf className="size-5 text-accent-strong" strokeWidth={1.25} />
  </span>;
}
