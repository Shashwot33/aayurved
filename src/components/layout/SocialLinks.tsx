import { contact } from "@/lib/contact";
import SocialIcon from "./SocialIcon";

const links = [
  { platform: "facebook", label: "Facebook", href: contact.facebookUrl },
  { platform: "tiktok", label: "TikTok", href: contact.tiktokUrl },
  { platform: "instagram", label: "Instagram", href: contact.instagramUrl },
] as const;

export default function SocialLinks() {
  return (
    <nav aria-label="Social links" className="flex items-center gap-1">
      {links.map(({ platform, label, href }) => (
        <a key={platform} href={href} target="_blank" rel="noopener noreferrer"
          aria-label={`${label} page (opens in a new tab)`}
          className="inline-grid size-9 place-items-center rounded-full hover:bg-primary-foreground/15 focus-visible:outline-primary-foreground">
          <SocialIcon platform={platform} />
        </a>
      ))}
    </nav>
  );
}
