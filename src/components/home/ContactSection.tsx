import DoctorHours from "@/components/layout/DoctorHours";
import Link from "next/link";
import { ArrowUpRight, Leaf, MapPin, MessageCircle } from "lucide-react";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import { contact } from "@/lib/contact";
import SocialIcon from "@/components/layout/SocialIcon";

const whatsappUrl = getWhatsAppUrl();

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export default function ContactSection() {
  return (
    <section
      id="contact"
      tabIndex={-1}
      aria-labelledby="contact-heading"
      className="bg-surface text-foreground"
    >
      <div className="mx-auto max-w-7xl px-6 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-12">
          <div>
            <p className="flex items-center gap-4 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              <span
                aria-hidden="true"
                className="h-px w-10 bg-accent"
              />
              Visit & Connect
            </p>

            <h2
              id="contact-heading"
              className="mt-5 max-w-xl font-heading text-4xl font-medium leading-tight text-primary sm:text-5xl lg:text-6xl"
            >
              Contact &amp; Location
            </h2>

            <p className="mt-6 max-w-lg font-body text-base leading-relaxed">
              For questions about treatments or plans, see the clinic&apos;s location below.
            </p>

            {!whatsappUrl && (
              <p className="mt-4 max-w-lg text-sm text-muted">
                Online inquiries are currently unavailable.
              </p>
            )}

            <div className="mt-9 flex flex-wrap gap-4">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-primary px-7 font-body text-sm font-semibold text-background transition-opacity hover:opacity-90 ${focusRing}`}
                >
                  <MessageCircle
                    aria-hidden="true"
                    className="h-5 w-5"
                  />
                  Inquire on WhatsApp
                  <span className="sr-only">
                    (opens in a new tab)
                  </span>
                </a>
              ) : null}

              <Link
                href="/services/therapies"
                className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-primary/30 px-7 font-body text-sm font-semibold text-primary transition-colors hover:bg-background ${focusRing}`}
              >
                Explore Treatments
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-4 w-4"
                />
              </Link>
            </div>
            {(contact.facebookUrl || contact.instagramUrl || contact.tiktokUrl) && (
              <div className="mt-6 flex flex-wrap items-center gap-5">
                {contact.facebookUrl && (
                  <a
                    href={contact.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook page (opens in a new tab)"
                    className={`inline-flex items-center gap-2 font-body text-sm font-semibold text-primary ${focusRing}`}
                  >
                    <SocialIcon platform="facebook" /> Facebook
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                )}
                {contact.instagramUrl && (
                  <a
                    href={contact.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram page (opens in a new tab)"
                    className={`inline-flex items-center gap-2 font-body text-sm font-semibold text-primary ${focusRing}`}
                  >
                    <SocialIcon platform="instagram" /> Instagram
                  </a>
                )}
                {contact.tiktokUrl && (
                  <a
                    href={contact.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 font-body text-sm font-semibold text-primary ${focusRing}`}
                  >
                    <SocialIcon platform="tiktok" /> TikTok
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-border bg-background p-3">
            <div className="relative rounded-md border border-accent/60 px-7 py-10 sm:px-10 sm:py-12">
              <Leaf
                aria-hidden="true"
                strokeWidth={1}
                className="pointer-events-none absolute right-5 top-5 h-16 w-16 rotate-12 text-accent/30"
              />

              <p className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-accent-strong">
                Exact Clinic Location
              </p>

              <h3 className="mt-5 max-w-xs font-heading text-3xl font-semibold leading-tight text-primary sm:text-4xl">
                {contact.centreName}
              </h3>

              <div className="mt-8 flex items-start gap-3 border-t border-border pt-7">
                <MapPin
                  aria-hidden="true"
                  className="mt-1 h-5 w-5 shrink-0 text-accent"
                  strokeWidth={1.75}
                />
                <div>
                  <p className="font-body text-sm font-semibold text-primary">
                    Clinic Location
                  </p>
                  <address className="mt-2 font-body text-base leading-relaxed not-italic">
                    {contact.addressLines.map((line) => <span key={line}>{line}<br /></span>)}
                  </address>
                </div>
              </div>

              <DoctorHours />

              <a
                href={contact.mapShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-9 inline-flex items-center gap-2 rounded-sm font-body text-sm font-semibold text-primary underline decoration-accent underline-offset-4 transition-opacity hover:opacity-75 ${focusRing}`}
              >
                Open in Google Maps
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-4 w-4"
                />
                <span className="sr-only">
                  (opens in a new tab)
                </span>
              </a>

              <a
                href={contact.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-4 inline-flex items-center gap-2 font-body text-sm font-semibold text-primary underline decoration-accent underline-offset-4 ${focusRing}`}
              >
                Get directions
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 overflow-hidden rounded-xl border border-border bg-background shadow-sm">
          <iframe
            title="Kanchan Ayurvedic Upachar Kendra location on Google Maps"
            src={contact.mapEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-[320px] w-full sm:h-[400px] lg:h-[460px]"
          />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-6 pb-8 sm:px-8 lg:px-10">
        <Link
          href="/contact"
          className="font-body text-sm font-semibold text-primary underline decoration-accent underline-offset-4"
        >
          View all contact options
        </Link>
      </div>
    </section>
  );
}
