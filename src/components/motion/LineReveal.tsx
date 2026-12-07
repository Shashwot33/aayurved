"use client";

import { motion, useReducedMotion } from "motion/react";
import { DURATION, EASE, VIEWPORT } from "@/lib/motion";

export default function LineReveal({ lines, className, id, hero = false }: {
  lines: readonly string[]; className?: string; id: string; hero?: boolean;
}) {
  const reduced = useReducedMotion();
  const Heading = hero ? "h1" : "h2";
  return <Heading id={id} className={className}>
    {lines.map((line, index) => (
      <span key={line} className="block overflow-hidden pb-[0.08em]">
        <motion.span className="block" initial={false}
          animate={hero && !reduced ? { y: [3, 0] } : undefined}
          whileInView={!hero && !reduced ? { y: ["105%", "0%"] } : undefined}
          viewport={VIEWPORT} transition={{ duration: DURATION.line, ease: EASE, delay: hero ? 0 : index * 0.12 }}>
          {line}{index < lines.length - 1 && " "}
        </motion.span>
      </span>
    ))}
  </Heading>;
}
