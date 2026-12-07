"use client";

import { useSyncExternalStore } from "react";
import { MapPin, Phone } from "lucide-react";
import { consultationHours, isClinicOpen } from "@/lib/consultation";
import { clinicNumbers, contact } from "@/lib/contact";
import SocialLinks from "../SocialLinks";

function subscribe(update: () => void) {
  const timer = window.setInterval(update, 30_000);
  return () => window.clearInterval(timer);
}

function clinicSnapshot() {
  return isClinicOpen(new Date());
}

export default function ClinicHeaderBar() {
  const open = useSyncExternalStore(subscribe, clinicSnapshot, () => null);
  const statusStyle = open === null
    ? "bg-secondary text-secondary-foreground"
    : open ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800";

  return (
    <div className="border-b border-primary/20 bg-[#36452a] text-primary-foreground">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-3 py-2 text-xs sm:px-8 lg:justify-between lg:px-10">
        <a href={contact.mapShareUrl} target="_blank" rel="noopener noreferrer"
          className="hidden items-center gap-1.5 font-semibold hover:underline xl:inline-flex">
          <MapPin aria-hidden="true" className="size-3.5" /> {contact.addressLines.slice(0,2).join(", ")}
        </a>
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center">
          <span className="font-semibold">Clinic</span>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold ${statusStyle}`} role="status">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {open === null ? "8 AM–7 PM" : open ? "Open now" : "Closed now"}
          </span>
          <span className="basis-full text-primary-foreground/85 sm:basis-auto">
            <span className="font-semibold">Doctor consultation time · </span>
            {consultationHours.map(({ days, time }) => days + " " + time).join(" · ")}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3">
          {clinicNumbers.map(({ label, number }) => (
            <a key={number} href={`tel:${number}`} aria-label={`Call ${label}`}
              className="inline-flex min-h-8 items-center gap-1 font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-primary-foreground">
              <Phone aria-hidden="true" className="size-3" /> {label}
            </a>
          ))}
          <SocialLinks />
        </div>
      </div>
    </div>
  );
}
