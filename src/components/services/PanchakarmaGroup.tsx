import Link from "next/link";
import { ArrowUpRight, Leaf } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { panchakarmaPractices, panchakarmaSource } from "@/data/panchakarma";

export default function PanchakarmaGroup() {
  return (
    <Reveal className="mt-10">
      <section id="panchakarma" aria-labelledby="panchakarma-heading" className="relative isolate overflow-hidden rounded-2xl border border-border bg-surface px-4 py-7 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-[17%] inset-y-12 -z-10 hidden rounded-[50%] border border-accent/45 bg-secondary/35 md:block" />
        <div className="grid gap-3 md:grid-cols-6 md:grid-rows-3 md:items-center md:gap-5">
          <div className="mx-auto w-full max-w-sm rounded-2xl border border-accent/60 bg-primary px-4 py-5 text-center text-primary-foreground md:col-span-2 md:col-start-3 md:row-start-2">
            <Leaf className="mx-auto mb-2 size-5 text-accent" aria-hidden="true" />
            <h2 id="panchakarma-heading" className="font-heading text-3xl text-primary-foreground">Panchakarma</h2>
            <p className="mt-2 text-xs">Explore the practices and bring your questions to a consultation.</p>
          </div>
          <ul role="list" className="grid grid-cols-2 gap-2 sm:gap-3 md:contents">
            {panchakarmaPractices.map((practice) => (
              <li key={practice.slug} className="last:col-span-2 md:col-span-2 md:first:col-start-3 md:first:row-start-1 md:nth-2:col-start-1 md:nth-2:row-start-2 md:nth-3:col-start-5 md:nth-3:row-start-2 md:nth-4:col-start-2 md:nth-4:row-start-3 md:last:col-span-2 md:last:col-start-4 md:last:row-start-3">
                <Link href={`/services/panchakarma/${practice.slug}`} className="group mx-auto flex h-full min-h-16 w-full items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-3 text-primary hover:border-accent sm:px-5">
                  <span>
                    <span className="block break-words font-heading text-lg leading-tight sm:text-2xl">{practice.name}</span>
                    {practice.alternate && <span className="text-xs text-muted">{practice.alternate}</span>}
                  </span>
                  <ArrowUpRight className="size-4 shrink-0 text-accent-strong" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <p className="mx-auto mt-6 max-w-xl text-center text-xs text-muted">
          Traditional classifications vary. A qualified practitioner can discuss what is appropriate for you.{" "}
          <a className="underline" href={panchakarmaSource}>CCRAS reference</a>
        </p>
      </section>
    </Reveal>
  );
}
