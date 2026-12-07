import LineReveal from "@/components/motion/LineReveal";
import Parallax from "@/components/motion/Parallax";
import Link from "next/link";
import { ArrowRight, Leaf } from "lucide-react";
import ImageOrPlaceholder from "@/components/services/ImageOrPlaceholder";

export default function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="home-hero relative isolate overflow-hidden border-b border-accent/80 bg-background">
      <Parallax className="lg:left-[42%]">
        <ImageOrPlaceholder src="/images/editorial/membership.webp" alt="" priority
          sizes="(min-width: 1024px) 58vw, 100vw" className="h-full w-full" imageClassName="object-cover object-[65%_bottom] lg:object-[67%_center]" />
      </Parallax>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-background via-background/95 via-57% to-background/0 to-88% lg:bg-linear-to-r lg:from-surface lg:via-background lg:via-42% lg:to-background/0 lg:to-68%" />
      <div className="mx-auto flex min-h-[37rem] max-w-7xl items-start px-7 pb-40 pt-13 sm:min-h-[39rem] sm:px-10 sm:pt-16 lg:min-h-[35rem] lg:items-center lg:px-12 lg:py-16 xl:px-16">
        <div className="w-full max-w-xl lg:max-w-[46%]">
          <p className="flex w-fit items-center gap-2 font-heading text-[clamp(1.25rem,6vw,1.875rem)] leading-tight text-primary sm:gap-3">
            <Leaf className="size-5 shrink-0 -rotate-25 text-accent-strong" aria-hidden="true" />
            <span className="border-b border-accent pb-1">A Moment of Stillness</span>
            <Leaf className="size-5 shrink-0 rotate-25 text-accent-strong" aria-hidden="true" />
          </p>
          <LineReveal hero id="hero-heading" lines={["Relax. Renew.", "Rejuvenate."]}
            className="mt-4 font-heading text-[clamp(2.7rem,5.7vw,5.2rem)] leading-none text-primary" />
          <p className="mt-5 max-w-[31rem] font-body text-base leading-relaxed text-foreground sm:text-lg">
            Unhurried massage and Ayurvedic-inspired therapies, offered in a quiet setting designed to help you slow down, breathe, and feel at ease.
          </p>
          <Link href="/services/therapies"
            className="group mt-7 inline-flex min-h-12 items-center gap-3 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground ring-1 ring-accent ring-offset-2 ring-offset-background">
            Explore Our Services <ArrowRight aria-hidden="true" className="size-4 text-accent motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
