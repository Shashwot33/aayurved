"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { DURATION, EASE, VIEWPORT } from "@/lib/motion";

export default function ImageReveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={false} viewport={VIEWPORT}
    whileInView={reduced ? undefined : { clipPath: ["inset(0 100% 0 0)", "inset(0)"] }}
    transition={{ duration: DURATION.line, ease: EASE }}>
    <motion.div className="origin-center" initial={false} viewport={VIEWPORT}
      whileInView={reduced ? undefined : { scale: [1.14, 1] }} transition={{ duration: DURATION.line, ease: EASE }}>
      {children}
    </motion.div>
  </motion.div>;
}
