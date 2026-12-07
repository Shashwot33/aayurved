import Image from "next/image";
import { therapyImage } from "@/lib/therapy-images";

export default function TherapyImagePreview({
  therapyId,
  therapyName,
}: {
  therapyId: string;
  therapyName: string;
}) {
  return (
    <section className="mt-6 space-y-3">
      <h2 className="text-xl font-semibold text-primary">
        Current therapy picture
      </h2>

      <div className="relative aspect-[4/3] w-full max-w-md overflow-hidden rounded-xl border border-border">
        <Image
          src={therapyImage(therapyId)}
          alt={therapyName}
          fill
          sizes="(min-width: 640px) 448px, 100vw"
          className="object-cover"
        />
      </div>

      <p className="text-sm text-muted">
        Image replacement controls will be added next.
      </p>
    </section>
  );
}
