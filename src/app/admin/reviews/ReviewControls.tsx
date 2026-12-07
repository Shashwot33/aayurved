"use client";

import { motion, useReducedMotion } from "motion/react";

export function ReviewToast({ result }: { result: { error?: string; message?: string } | null }) {
  const reduced = useReducedMotion();
  if (!result) return null;
  return (
    <motion.p key={result.error ?? result.message} role={result.error ? "alert" : "status"}
      initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="fixed right-4 bottom-4 z-40 max-w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-accent bg-surface p-4 text-sm font-semibold text-primary shadow-md">
      {result.error ?? result.message}
    </motion.p>
  );
}
