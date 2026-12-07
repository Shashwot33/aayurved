import "./visit-bento.css";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, Leaf } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import ImageOrPlaceholder from "@/components/services/ImageOrPlaceholder";
import { contact } from "@/lib/contact";
import type { TherapyDetail } from "@/types/services";
import ServiceChips from "./ServiceChips";

export default function VisitBento({ therapies }: { therapies: readonly TherapyDetail[] }) {
  const featured = therapies.find(({ slug }) => slug === "basti-tens-cupping-whole-body-steam");

  return (
    <section aria-labelledby="services-overview-heading" className="bg-surface">
      <div className="mx-auto max-w-7xl px-5 pb-12 pt-7 sm:px-8 sm:pb-16 lg:px-10">
        <div className="mx-auto mb-5 flex max-w-xl items-center justify-center gap-3 sm:gap-5">
          <span aria-hidden="true" className="h-px flex-1 bg-accent/75" />
          <Leaf aria-hidden="true" className="size-4 shrink-0 -rotate-35 text-primary/65" />
          <h2 id="services-overview-heading" className="text-center font-heading text-4xl text-primary">Our Services</h2>
          <Leaf aria-hidden="true" className="size-4 shrink-0 rotate-35 text-primary/65" />
          <span aria-hidden="true" className="h-px flex-1 bg-accent/75" />
        </div>
        <Reveal>
          <ServiceChips services={therapies.map(({ slug, name, catalogName }) => ({ slug, name: catalogName ?? name }))} />
          <div className="mt-4 text-center">
            <Link href="/services/therapies#panchakarma" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline decoration-accent underline-offset-4">
              Explore Panchakarma <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </Reveal>
        <div className={`vb-bento${featured ? " vb-bento-featured" : ""}`}>
          <Reveal index={1}>
            <article className="vb-card vb-about">
              <ImageOrPlaceholder
                src="/images/editorial/treatments.webp"
                alt=""
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="vb-photo"
              />
              <div className="vb-content">
                <h3 className="vb-h">About Kanchan Ayurveda</h3>
                <p>An Ayurvedic wellness centre in {contact.addressLines.join(", ")}, offering traditional massage, herbal steam and treatment packages.</p>
                <Link href="/about" className="vb-btn">
                  About our centre <ArrowRight aria-hidden="true" size={16} />
                </Link>
              </div>
            </article>
          </Reveal>
          <Reveal index={2}>
            <article className="vb-card vb-plan">
              <div className="vb-content">
                <CalendarDays aria-hidden="true" size={36} strokeWidth={1.5} className="text-primary" />
                <h3 className="vb-h">Plan Your Visit</h3>
                <p>Check doctor consultation hours, get directions and ask the centre about appointments.</p>
                <Link href="/contact" className="vb-btn">
                  Contact the centre <ArrowRight aria-hidden="true" size={16} />
                </Link>
              </div>
            </article>
          </Reveal>
          {featured && (
            <Reveal index={3}>
              <Link href={`/services/therapies/${featured.slug}`} className="vb-card vb-tile group">
                <ImageOrPlaceholder
                  src={featured.image}
                  alt={featured.imageAlt}
                  sizes="(min-width: 1024px) 24vw, (min-width: 640px) 50vw, 100vw"
                  className="vb-tile-img"
                />
                <div className="vb-cap">
                  <h3 className="vb-h">Basti Combination</h3>
                  <span className="vb-arrow" aria-hidden="true"><ArrowUpRight size={16} /></span>
                </div>
              </Link>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
