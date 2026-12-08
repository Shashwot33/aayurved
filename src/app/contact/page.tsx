import DoctorHours from "@/components/layout/DoctorHours";
import type { Metadata } from "next";
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { clinicNumbers, contact } from "@/lib/contact";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import { pageMetadata } from "@/lib/site-metadata";
import SocialIcon from "@/components/layout/SocialIcon";

export const metadata: Metadata = pageMetadata(
  "/contact",
  "Contact & Location",
  "Contact Kanchan Ayurvedic Upachar Kendra in Madhyapur Thimi–4, Bhaktapur, Nepal.",
);

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export default function ContactPage() {
  const whatsappLinks = clinicNumbers.map((phone) => ({ ...phone, href: getWhatsAppUrl(undefined, phone) }));

  return (
    <div className="relative bg-background text-foreground">
      <div className="relative mx-auto max-w-7xl px-6 py-12 sm:px-8 sm:py-16 lg:px-10">
        <header className="max-w-3xl">
          <p className="flex items-center gap-4 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            <span className="h-px w-10 bg-accent" aria-hidden="true" />
            Visit & Connect
          </p>
          <h1 className="mt-5 font-heading text-5xl font-medium text-primary sm:text-6xl">Contact Us</h1>
          <p className="mt-5 font-body leading-relaxed">
            Reach out to ask about services and appointments. Find the clinic at its verified map pin in Madhyapur Thimi–4, Bhaktapur.
          </p>
        </header>

        <div className="mt-10 space-y-8">
          <section className="overflow-hidden rounded-lg border border-border bg-surface p-3" aria-label="Map and directions">
            <iframe
              title={`${contact.centreName} on Google Maps`}
              src={contact.mapEmbedUrl}
              loading="eager"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-[320px] w-full rounded-md border border-accent/60 sm:h-[420px]"
            />
            <div className="flex flex-wrap gap-5 p-4">
              <a href={contact.mapShareUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 font-body text-sm font-semibold text-primary underline decoration-accent underline-offset-4 ${focusRing}`}>
                Open in Google Maps <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <a href={contact.directionsUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 font-body text-sm font-semibold text-primary underline decoration-accent underline-offset-4 ${focusRing}`}>
                Get directions <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
          </section>
          <section className="rounded-lg border border-border bg-surface p-3" aria-labelledby="contact-options-heading">
            <div className="rounded-md border border-accent/60 p-6 sm:p-8">
              <h2 id="contact-options-heading" className="font-heading text-3xl font-semibold text-primary">
                {contact.centreName}
              </h2>
              <address className="mt-5 flex items-start gap-3 font-body not-italic">
                <MapPin aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-accent" />
                <span>{contact.addressLines.map((line) => <span key={line}>{line}<br /></span>)}</span>
              </address>
              <div className="mt-7 space-y-3">
                <a href={`mailto:${contact.email}`} className={`flex min-h-12 items-center gap-3 rounded-full border border-border px-5 font-body text-sm font-semibold text-primary ${focusRing}`}>
                  <Mail aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span className="break-all">{contact.email}</span>
                </a>
                {clinicNumbers.map(({ number, label }) => (
                  <a key={number} href={`tel:${number}`} className={`flex min-h-12 items-center gap-3 rounded-full border border-border px-5 font-body text-sm font-semibold text-primary ${focusRing}`}>
                    <Phone aria-hidden="true" className="h-4 w-4" /> Call {label}
                  </a>
                ))}
                {whatsappLinks.map(({ href, label }) => href && (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={`flex min-h-12 items-center gap-3 rounded-full bg-primary px-5 font-body text-sm font-semibold text-background ${focusRing}`}>
                    <MessageCircle aria-hidden="true" className="h-4 w-4" /> WhatsApp {label}
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                ))}
                {contact.facebookUrl && (
                  <a href={contact.facebookUrl} target="_blank" rel="noopener noreferrer" className={`flex min-h-12 items-center gap-3 rounded-full border border-border px-5 font-body text-sm font-semibold text-primary ${focusRing}`}>
                    <SocialIcon platform="facebook" /> Facebook page
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                )}
                {contact.instagramUrl && (
                  <a href={contact.instagramUrl} target="_blank" rel="noopener noreferrer" className={`flex min-h-12 items-center gap-3 rounded-full border border-border px-5 font-body text-sm font-semibold text-primary ${focusRing}`}>
                    <SocialIcon platform="instagram" /> Instagram page
                  </a>
                )}
                {contact.tiktokUrl && (
                  <a href={contact.tiktokUrl} target="_blank" rel="noopener noreferrer" className={`flex min-h-12 items-center gap-3 rounded-full border border-border px-5 font-body text-sm font-semibold text-primary ${focusRing}`}>
                    <SocialIcon platform="tiktok" /> TikTok page
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                )}
              </div>
              <DoctorHours />
            </div>
          </section>


        </div>
      </div>
    </div>
  );
}
