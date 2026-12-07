import "./visit-bento.css";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import ImageOrPlaceholder from "@/components/services/ImageOrPlaceholder";
import { contact } from "@/lib/contact";
import type { TherapyDetail } from "@/types/services";

const chips = [
  { slug: "ayurvedic-massage", label: "Ayurvedic Massage" },
  { slug: "head-massage-shiro-dhara", label: "Shirodhara" },
  { slug: "potli-massage-therapy", label: "Potli Massage" },
  { slug: "ayurvedic-massage-with-therapy-cupping-tens", label: "Massage & Cupping" },
  { slug: "acupuncture", label: "Acupuncture" },
  { slug: "basti-tens-cupping-whole-body-steam", label: "Basti Combination" },
  { slug: "single-herbal-steam", label: "Herbal Steam" },
  { slug: "sauna-steam-single", label: "Sauna & Steam" },
];

export default function VisitBento({ therapies }: { therapies: readonly TherapyDetail[] }) {
  const published = new Set(therapies.map(({ slug }) => slug));
  const featured = therapies.find(({ slug }) => slug === "basti-tens-cupping-whole-body-steam");

  return (
    <section aria-labelledby="services-overview-heading" className="bg-surface">
      <div className="mx-auto max-w-7xl px-5 pb-12 pt-7 sm:px-8 sm:pb-16 lg:px-10">
        <h2 id="services-overview-heading" className="mb-5 text-center font-heading text-4xl text-primary">
          Our Services
        </h2>
        <Reveal>
          <ul className="vb-chips">
            {chips.filter(({ slug }) => published.has(slug)).map(({ slug, label }) => (
              <li key={slug}>
                <Link href={`/services/therapies/${slug}`} className="vb-chip">{label}</Link>
              </li>
            ))}
          </ul>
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
                <Link href="/about" className="vb-btn vb-btn-gold">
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
                <Link href="/contact" className="vb-btn vb-btn-dark">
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
