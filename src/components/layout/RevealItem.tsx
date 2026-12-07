import type { ReactNode } from "react";
import Reveal from "@/components/motion/Reveal";

export default function RevealItem({ children, className, index }: { children: ReactNode; className?: string; index?: number }) {
  return <Reveal as="li" className={className} index={index}>{children}</Reveal>;
}
