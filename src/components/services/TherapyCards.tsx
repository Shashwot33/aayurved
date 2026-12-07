import RevealItem from "@/components/layout/RevealItem";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { TherapyCategory } from "@/types/services";
import { therapyImage } from "@/lib/therapy-images";
import ImageOrPlaceholder from "./ImageOrPlaceholder";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export default function TherapyCards({
  categories,
}: {
  categories: readonly TherapyCategory[];
}) {
  return (
    <div className="mt-8 space-y-12 sm:mt-10">
      {categories.map((category) => (
        <section
          key={category.id}
          aria-labelledby={`${category.id}-heading`}
          className="space-y-5"
        >
          <div className="max-w-2xl">
            <h2
              id={`${category.id}-heading`}
              className="font-heading text-3xl font-semibold leading-tight text-primary sm:text-4xl"
            >
              {category.title}
            </h2>
          </div>

          <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {category.services.map((service, index) => (
              <RevealItem index={index} key={service.id} className="list-none">
                <article className="group overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-[border-color,box-shadow,transform] duration-500 hover:border-accent hover:shadow-lg motion-safe:hover:-translate-y-1">
                  <div className="relative aspect-[4/3] w-full bg-primary/5">
                    <ImageOrPlaceholder
                      src={service.image ?? therapyImage(service.id, service.slug)}
                      alt={service.name}
                      sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw"
                      className="aspect-[4/3]"
                    />
                  </div>

                  <div className="space-y-4 p-5">
                    <div className="space-y-2">
                      <h3 className="font-heading text-2xl font-semibold leading-tight text-primary">
                        {service.name}
                      </h3>
                      {service.hook && <p className="font-body text-sm leading-relaxed text-muted">{service.hook}</p>}

                    </div>

                    {service.href || service.slug ? (
                      <Link
                        href={service.href ?? `/services/therapies/${service.slug}`}
                        className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 py-3 font-body text-sm font-semibold text-background transition-colors hover:bg-primary/90 ${focusRing}`}
                      >
                        View therapy details
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </Link>
                    ) : (
                      <p className="font-body text-sm text-muted">
                        Please contact the centre for more details.
                      </p>
                    )}
                  </div>
                </article>
              </RevealItem>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
