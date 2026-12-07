"use client";

import { Children, type ReactNode } from "react";
import Reveal from "./Reveal";

export default function RevealGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={className}>{Children.map(children, (child, index) => child ?
    <Reveal as="li" index={index} className="min-w-0">{child}</Reveal> : null)}</ul>;
}
