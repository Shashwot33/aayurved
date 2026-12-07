import ImageReveal from "@/components/motion/ImageReveal";
import Reveal from "@/components/motion/Reveal";
import EditorialBackdrop from "@/components/layout/EditorialBackdrop";
import Link from "next/link";
import { ArrowLeft, Leaf, MessageCircle } from "lucide-react";
import type { TherapyDetail, TreatmentPackage } from "@/types/services";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import { catalogPackages, catalogTherapies } from "@/lib/catalog";
import { relatedServices } from "@/lib/related-services";
import ImageOrPlaceholder from "./ImageOrPlaceholder";
import RecommendationDial from "./RecommendationDial";

type Service = TherapyDetail | TreatmentPackage;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

function serviceHref(service: Service): string {
  return "type" in service
    ? `/services/packages/${service.slug}`
    : `/services/therapies/${service.slug}`;
}

function optionRelationship(service: Service, option: Service, related: boolean) {
  if (!related) return "Another service to explore";
  const themes = [
    [/steam|sauna/, "Compare steam and sauna options"],
    [/shiro-dhara/, "Compare Shiro-Dhara options"],
    [/basti/, "Compare Basti listings"],
    [/massage/, "Compare massage options"],
  ] as const;
  const theme = themes.find(([pattern]) => pattern.test(service.slug) && pattern.test(option.slug));
  if (theme) return theme[1];
  if (service.category.trim().toLowerCase() === option.category.trim().toLowerCase()) return "Another option in this category";
  return "An option to discuss with your practitioner";
}

export default async function ServiceDetail({
  service,
  backHref,
  backLabel,
}: {
  service: Service;
  backHref: string;
  backLabel: string;
}) {
  const whatsappUrl = getWhatsAppUrl(
    `Namaste! I would like to get "${service.name}" at Kanchan Ayurvedic Upachar Kendra.`,
  );
  const [publishedTherapies, publishedPackages] = await Promise.all([catalogTherapies(), catalogPackages()]);
  const related = relatedServices<Service>(service, [...publishedTherapies, ...publishedPackages]);
  const options = related.length > 0 ? related : [...("type" in service ? publishedPackages : publishedTherapies)]
    .filter((item) => item.slug !== service.slug).slice(0, 3);

  const sections = [
    ["What it is", service.whatItIs],
    ["How it is done", service.howItIsDone],
    ["Why it is done", service.whyItIsDone],
    ["Who it may suit", service.suitableFor],
    ["What to expect", service.whatToExpect],
    ["Good to know", service.goodToKnow],
  ] as const;

  return (
    <div className="relative bg-background text-foreground">
      <EditorialBackdrop src="/images/editorial/treatments.webp" />
      <div className="relative mx-auto max-w-7xl px-6 pb-28 pt-10 sm:px-8 sm:pb-32 sm:pt-14 lg:px-10 lg:pb-14">
        <Link
          href={backHref}
          className={`inline-flex items-center gap-2 rounded-sm font-body text-sm font-semibold text-primary transition-opacity hover:opacity-80 ${focusRing}`}
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
          {backLabel}
        </Link>

        <article className="mt-7 lg:mt-10">
          <header className="max-w-4xl">
            <p className="flex items-center gap-4 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              <span aria-hidden="true" className="h-px w-10 bg-accent" />
              {service.category}
            </p>
            <h1 className="mt-5 font-heading text-4xl font-medium leading-[1.05] text-primary sm:text-5xl lg:text-6xl">
              {service.name}
            </h1>
            {service.hook && <p className="mt-4 max-w-xl text-lg text-muted">{service.hook}</p>}
            <div aria-hidden="true" className="mt-8 flex items-center gap-4">
              <span className="h-px w-16 bg-accent" />
              <Leaf className="h-5 w-5 text-accent" strokeWidth={1.25} />
            </div>
          </header>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)] lg:gap-12">
            <div className="contents min-w-0 lg:block">
              <div className="order-1 space-y-4 font-body leading-relaxed">
                {service.overview.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <ImageReveal className="order-3 overflow-hidden rounded-lg border border-border lg:mt-8">
                <ImageOrPlaceholder
                  src={service.image}
                  alt={service.imageAlt}
                  sizes="(min-width: 1280px) 750px, (min-width: 1024px) 61vw, calc(100vw - 3rem)"
                  priority
                  quality={90}
                  className="aspect-[4/5]"
                  imageClassName="object-cover"
                />
              </ImageReveal>
              <div className="order-4 space-y-8 lg:mt-10">
                {sections.filter(([, content]) => content.length > 0).map(([heading, content]) => (
                  <section key={heading} aria-labelledby={`detail-${heading.replaceAll(" ", "-")}`}>
                    <Reveal as="h2"
                      id={`detail-${heading.replaceAll(" ", "-")}`}
                      className="font-heading text-3xl font-semibold text-primary"
                    >
                      {heading}
                    </Reveal>
                    {Array.isArray(content) ? (
                      <ol className="mt-4 list-decimal space-y-3 pl-6 font-body leading-relaxed marker:font-semibold marker:text-accent-strong">
                        {content.map((step) => <li key={step}>{step}</li>)}
                      </ol>
                    ) : (
                      <p className="mt-4 font-body leading-relaxed">{content}</p>
                    )}
                  </section>
                ))}
              </div>
            </div>

            <aside className="contents lg:block lg:self-start">
              <div className="order-2 min-w-0 empty:hidden">
                <RecommendationDial key={service.slug} related={related.length > 0} options={options.map((item) => ({
                  href: serviceHref(item),
                  name: item.name,
                  image: item.image,
                  description: item.hook || item.shortDescription,
                  relationship: optionRelationship(service, item, related.length > 0),
                }))} />
              </div>
              <div className="order-5 rounded-lg border border-border bg-surface p-3 lg:mt-6">
                <div className="relative rounded-md border border-accent/60 px-6 py-8 sm:px-8">
                  <Leaf
                    aria-hidden="true"
                    strokeWidth={1}
                    className="pointer-events-none absolute right-4 top-4 h-14 w-14 rotate-12 text-accent/30"
                  />
                  <h2 className="font-heading text-3xl font-semibold text-primary">Plan your visit</h2>
                  <dl className="mt-6 border-t border-border pt-5 font-body text-sm">
                    <dt className="text-xs uppercase tracking-[0.15em] opacity-80">Duration</dt>
                    <dd className="mt-1 font-medium">{service.duration}</dd>
                  </dl>
                  <p className="mt-5 font-body text-xs leading-relaxed text-muted">
                    Contact the centre to ask about availability and arrangements.
                  </p>
                  {whatsappUrl ? (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-body text-sm font-semibold text-background hover:opacity-90 ${focusRing}`}
                    >
                      <MessageCircle aria-hidden="true" className="h-4 w-4" />
                      Get this Package
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  ) : (
                    <span
                      aria-disabled="true"
                      className="mt-6 inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-primary/40 px-6 font-body text-sm font-semibold text-background"
                    >
                      <MessageCircle aria-hidden="true" className="h-4 w-4" />
                      Get this Package
                    </span>
                  )}
                </div>
              </div>
            </aside>
          </div>

        </article>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-center gap-3">
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-background ${focusRing}`}
            >
              <MessageCircle aria-hidden="true" className="h-4 w-4" />
              Get this Package
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : (
            <span aria-disabled="true" className="inline-flex min-h-11 items-center rounded-full bg-primary/40 px-5 text-sm font-semibold text-background">
              Get this Package
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
