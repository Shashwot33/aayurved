import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin, Phone } from "lucide-react";
import { clinicNumbers, contact } from "@/lib/contact";
import SocialIcon from "./SocialIcon";
import { homeHref } from "./navbar/navData";

const links = [
  { label: "Home", href: homeHref },
  { label: "Treatments & Therapies", href: "/services/therapies" },
  { label: "Treatment Plans & Combinations", href: "/services/packages" },
  { label: "Reviews", href: "/reviews" },
  { label: "Blog", href: "/blog" },
  { label: "Contact Us", href: "/contact" },
] as const;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-background";

export default function Footer() {
  return (
    <footer className="border-t-2 border-accent bg-primary text-background">
      <div className="mx-auto max-w-7xl px-6 pb-8 pt-16 sm:px-8 sm:pt-20 lg:px-10">
        <div className="grid gap-12 border-b border-background/20 pb-14 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] lg:gap-16">
          <div>
            <a
              href={homeHref}
              aria-label="Kanchan Ayurvedic Upachar Kendra, home"
              className={`inline-flex items-start gap-3 rounded-sm ${focusRing}`}
            >
              <Image
                src="/images/kanchan-logo.png"
                alt=""
                width={64}
                height={64}
                className="h-16 w-16 shrink-0 rounded-full bg-background object-contain"
              />
              <span className="flex flex-col">
                <span className="font-heading text-3xl font-semibold tracking-[0.1em] text-background">
                  KANCHAN
                </span>
                <span className="font-body text-[0.625rem] uppercase tracking-[0.14em] text-background/75">
                  Ayurvedic Upachar Kendra
                </span>
              </span>
            </a>

            <p className="mt-6 max-w-sm font-body text-sm leading-relaxed text-background/80">
              Explore Ayurvedic treatments and wellness offerings at our centre
              in {contact.addressLines.join(", ")}.
            </p>

            <p className="mt-5 font-heading text-xl italic text-accent">
              Health Naturally... Life Better...
            </p>
          </div>

          <div>
            <h2 className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-background">
              Explore
            </h2>
            <nav aria-label="Footer navigation" className="mt-6">
              <ul className="space-y-4">
                {links.map((item) => {
                  const FooterAnchor = item.href === homeHref ? "a" : Link;
                  return (
                    <li key={item.href}>
                      <FooterAnchor
                        href={item.href}
                        className={`rounded-sm font-body text-sm text-background/85 transition-colors hover:text-background ${focusRing}`}
                      >
                        {item.label}
                      </FooterAnchor>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <div>
            <h2 className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-background">
              Visit & Connect
            </h2>

            <p className="mt-6 flex items-start gap-3 font-body text-sm leading-relaxed text-background/85">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                strokeWidth={1.5}
              />
              <span>{contact.addressLines.map((line) => <span key={line}>{line}<br /></span>)}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4">
              {clinicNumbers.map(({ label, number }) => <a key={number} href={`tel:${number}`}
                aria-label={`Call ${label}`} className={`inline-flex min-h-10 items-center gap-2 text-sm underline decoration-accent underline-offset-4 ${focusRing}`}>
                <Phone aria-hidden="true" className="size-3" /> {label}
              </a>)}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
              <a
                href={contact.mapShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 font-body text-sm text-background/85 underline decoration-accent underline-offset-4 ${focusRing}`}
              >
                Open in Google Maps
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <a
                href={contact.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 font-body text-sm text-background/85 underline decoration-accent underline-offset-4 ${focusRing}`}
              >
                Get directions
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
            <div className="mt-4 flex gap-4">
              {contact.facebookUrl && (
                <a href={contact.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook page" className={focusRing}>
                  <SocialIcon platform="facebook" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
              {contact.instagramUrl && (
                <a href={contact.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram page" className={focusRing}>
                  <SocialIcon platform="instagram" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-7 font-body text-xs text-background/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Kanchan Ayurvedic Upachar Kendra.
          </p>
        </div>
      </div>
    </footer>
  );
}


