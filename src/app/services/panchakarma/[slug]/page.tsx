import Link from "next/link";
import { notFound } from "next/navigation";
import { panchakarmaPractices, panchakarmaSource } from "@/data/panchakarma";
import { pageMetadata } from "@/lib/site-metadata";

export async function generateMetadata({ params }: PageProps<"/services/panchakarma/[slug]">) {
  const { slug } = await params;
  const practice = panchakarmaPractices.find((item) => item.slug === slug);
  if (!practice) notFound();
  return pageMetadata(`/services/panchakarma/${slug}`, practice.name, practice.summary);
}

export default async function PracticePage({ params }: PageProps<"/services/panchakarma/[slug]">) {
  const { slug } = await params;
  const practice = panchakarmaPractices.find((item) => item.slug === slug);
  if (!practice) notFound();

  return (
    <article className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
      <Link href="/services/therapies#panchakarma" className="text-sm font-semibold text-primary underline">Back to Panchakarma</Link>
      <header className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent-strong">Panchakarma</p>
        <h1 className="mt-3 font-heading text-5xl text-primary">{practice.name}{practice.alternate ? ` (${practice.alternate})` : ""}</h1>
        <p className="mt-4 text-lg">{practice.summary}</p>
      </header>
      <section className="mt-8 rounded-xl border border-border bg-surface p-5 sm:p-7">
        <h2 className="font-heading text-3xl text-primary">What to discuss with a practitioner</h2>
        <p className="mt-3">{practice.question}</p>
        <p className="mt-3">Ask the clinic about availability. A qualified practitioner should assess suitability before any procedure is planned.</p>
        <Link href="/contact" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Contact the clinic</Link>
      </section>
      <section className="mt-8">
        <h2 className="font-heading text-3xl text-primary">Related Panchakarma practices</h2>
        <ul className="mt-3 flex flex-wrap gap-3">
          {panchakarmaPractices.filter((item) => item.slug !== slug).map((item) => (
            <li key={item.slug}><Link href={`/services/panchakarma/${item.slug}`} className="inline-flex min-h-11 items-center rounded-md border border-border bg-surface px-4 font-semibold text-primary hover:border-accent">{item.name}</Link></li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">These practices are listed for comparison. Discuss any preparation, follow-up, or combination with your practitioner.</p>
        <a className="mt-4 inline-block text-sm underline" href={panchakarmaSource}>Source: Central Council for Research in Ayurvedic Sciences</a>
      </section>
    </article>
  );
}
