"use client";

import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

const desktop = "(min-width: 1024px) and (pointer: fine)";

function subscribe(listener: () => void) {
  const query = matchMedia(desktop);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

export default function Parallax({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const canMove = useSyncExternalStore(subscribe, () => matchMedia(desktop).matches, () => false);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 20]);
  return <div ref={ref} aria-hidden="true" className={`home-photo-scroll pointer-events-none absolute inset-0 -z-20 ${className}`}>
    <motion.div className="absolute inset-0 -top-5" style={canMove && !reduced ? { y } : undefined}>
      {children}
    </motion.div>
  </div>;
}
