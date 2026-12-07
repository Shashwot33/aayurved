"use client";

import Image from "next/image";
import { useState } from "react";
import { Leaf } from "lucide-react";
import { blogDefaultImage } from "@/data/images";

function CoverImage({
  image,
  alt,
  sizes,
}: {
  image: string;
  alt: string;
  sizes: string;
}) {
  const [failed, setFailed] = useState(false);

  return image && !failed ? (
    <div className="relative aspect-[16/9] overflow-hidden bg-secondary">
      <Image src={image} alt={alt} fill sizes={sizes}
        unoptimized={image.startsWith("https:") || image.startsWith("/editorial-media/")}
        onError={() => setFailed(true)} className="object-cover" />
    </div>
  ) : (
    <div role="img" aria-label={alt} className="flex aspect-[16/9] items-center justify-center bg-secondary text-primary/70">
      <Leaf aria-hidden="true" className="h-16 w-16" strokeWidth={0.8} />
    </div>
  );
}

export default function BlogCover({
  src,
  alt,
  sizes,
}: {
  src: string | null;
  alt: string;
  sizes: string;
}) {
  const image = src ?? blogDefaultImage;

  return <CoverImage key={image} image={image} alt={alt} sizes={sizes} />;
}
