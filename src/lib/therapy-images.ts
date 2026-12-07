import { treatmentFallbackImage } from "@/data/images";

const therapyImages: Record<string, string> = {
  "massageWithTherapy": "ayurvedic-massage-with-therapy-cupping-tens.jpg",
  "potli-massage-therapy": "potli-massage-hd.webp",
  "singleHerbalSteam": "single-herbal-steam.jpg",
  "singleSaunaSteam": "sauna-steam-single.jpg",
  "groupSaunaSteam": "sauna-steam-group.jpg",
  "ayurvedic-massage-herbal-steam": "ayurvedic-massage-herbal-steam.png",
  "ayurvedic-massage-sauna-steam": "massage-sauna-steam.png",
  "headMassageShiroDhara": "head-massage-shirodhara.png",
  "bastiCombination": "basti-tens-cupping-whole-body-steam.jpg",
  "shiro-dhara-seven-day": "shirodhara-seven-days.png",
  "matra-basti-one-week": "matra-basti-one-week.png",
  "ayurvedic-facial": "ayurvedic-facial.png",
  "acupuncture": "acupuncture.png",
  "leechTherapy": "leech-therapy.png",
  "kothiMusaKhil": "kothi-musa-khil.png",
  "detox-foot-spa": "detox-foot-spa.jpg",
};

export function therapyImage(id: string): string {
  if (id === "ayurvedic-massage") return "/images/editorial/massage.webp";
  const file = therapyImages[id];
  return file ? `/images/therapies/${file}` : treatmentFallbackImage;
}
