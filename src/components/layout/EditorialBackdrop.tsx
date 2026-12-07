import Image from "next/image";

export default function EditorialBackdrop({ src }: { src: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[30rem] overflow-hidden sm:h-[34rem]">
      <Image src={src} alt="" fill sizes="100vw" className="object-cover object-[65%_center]" />
      <div className="absolute inset-0 bg-linear-to-r from-background via-background/85 to-background/25" />
      <div className="absolute inset-0 bg-linear-to-t from-background via-background/20 to-background/45" />
    </div>
  );
}
