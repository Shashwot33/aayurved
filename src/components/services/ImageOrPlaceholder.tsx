"use client";

import Image from "next/image";
import { useState } from "react";
import { Leaf } from "lucide-react";
import { treatmentFallbackImage } from "@/data/images";

type Props = {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  quality?: number;
  className?: string;
  imageClassName?: string;
};

export default function ImageOrPlaceholder({
  src,
  alt,
  sizes,
  priority = false,
  quality,
  className = "",
  imageClassName,
}: Props) {
  const [failed, setFailed] = useState<string[]>([]);

  const image = src && !failed.includes(src) ? src : treatmentFallbackImage;
  return (
    <div className={`relative overflow-hidden bg-secondary ${className}`}>
      {failed.includes(image) ? (
        <div className="absolute inset-0 flex items-center justify-center bg-secondary text-primary/70">
          <Leaf aria-hidden="true" className="h-16 w-16" strokeWidth={0.8} />
        </div>
      ) : (
        <Image
          src={image}
          alt={alt}
          fill
          sizes={sizes}
          quality={quality}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          unoptimized={image.startsWith("https:") || image.startsWith("/editorial-media/")}
          onError={() => setFailed((previous) => [...previous, image])}
          className={imageClassName ?? "object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"}
        />
      )}
    </div>
  );
}
