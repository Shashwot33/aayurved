"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Droplets, Flower2, Hand, Leaf, Sparkles, Waves, Wind } from "lucide-react";

const chips = [
  { slug: "ayurvedic-massage", label: "Ayurvedic Massage", icon: Hand },
  { slug: "head-massage-shiro-dhara", label: "Shirodhara", icon: Droplets },
  { slug: "potli-massage-therapy", label: "Potli Massage", icon: Flower2 },
  { slug: "ayurvedic-massage-with-therapy-cupping-tens", label: "Massage & Cupping", icon: Sparkles },
  { slug: "acupuncture", label: "Acupuncture", icon: Leaf },
  { slug: "basti-tens-cupping-whole-body-steam", label: "Basti Combination", icon: Waves },
  { slug: "single-herbal-steam", label: "Herbal Steam", icon: Wind },
  { slug: "sauna-steam-single", label: "Sauna & Steam", icon: Wind },
];

type ServiceName = { slug: string; name: string };

export default function ServiceChips({ services }: { services: ServiceName[] }) {
  const [activeSlug, setActiveSlug] = useState<string>();
  const details = useRef<HTMLDivElement>(null);
  const availableChips = chips.filter(({ slug }) => services.some((service) => service.slug === slug));
  const active = services.find(({ slug }) => slug === activeSlug);
  const ActiveIcon = availableChips.find(({ slug }) => slug === activeSlug)?.icon;

  if (availableChips.length === 0) return null;

  return (
    <div onKeyDown={(event) => {
      if (event.key === "Escape") {
        details.current?.parentElement?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
        setActiveSlug(undefined);
      }
    }}>
      <ul className="vb-chips">
        {availableChips.map(({ slug, label, icon: Icon }) => (
          <li key={slug}>
            <button
              type="button"
              className="vb-chip"
              aria-controls="service-chip-details"
              aria-expanded={activeSlug === slug}
              onPointerEnter={(event) => { if (event.pointerType === "mouse") setActiveSlug(slug); }}
              onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setActiveSlug(slug); }}
              onClick={(event) => {
                setActiveSlug(slug);
                if (event.detail === 0) {
                  requestAnimationFrame(() => details.current?.querySelector("a")?.focus());
                } else if (event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === "touch") {
                  requestAnimationFrame(() => details.current?.scrollIntoView({ block: "nearest", behavior: "instant" }));
                }
              }}
            >
              <Icon aria-hidden="true" size={19} strokeWidth={1.65} />
              {label}
            </button>
          </li>
        ))}
      </ul>
      <div ref={details} id="service-chip-details" className="vb-chip-preview" hidden={!active}>
        {active && ActiveIcon && (
          <div key={active.slug} className="vb-chip-preview-content">
            <p className="vb-chip-full-name">
              <ActiveIcon aria-hidden="true" size={23} strokeWidth={1.6} />
              <span>{active.name}</span>
            </p>
            <Link href={`/services/therapies/${active.slug}`} className="vb-chip-details-link">
              View therapy details <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
