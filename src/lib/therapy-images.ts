import { treatmentFallbackImage } from "@/data/images";
import { therapies } from "@/data/therapies";

const therapySlugs: Record<string, string> = {
  massageWithTherapy: "ayurvedic-massage-with-therapy-cupping-tens",
  singleHerbalSteam: "single-herbal-steam",
  singleSaunaSteam: "sauna-steam-single",
  groupSaunaSteam: "sauna-steam-group",
  headMassageShiroDhara: "head-massage-shiro-dhara",
  bastiCombination: "basti-tens-cupping-whole-body-steam",
  leechTherapy: "leech-therapy",
  kothiMusaKhil: "kothi-musa-khil",
};

const packageImages: Record<string, string> = {
  "ayurvedic-massage-sauna-steam": "massage-sauna-steam.png",
  "shiro-dhara-seven-day": "shirodhara-seven-days.png",
  "matra-basti-one-week": "matra-basti-one-week.png",
};

export function therapyImage(id: string, slug = therapySlugs[id] ?? id): string {
  const therapy = therapies.find((entry) => entry.slug === slug);
  if (therapy?.image) return therapy.image;

  const file = packageImages[id];
  return file ? `/images/therapies/${file}` : treatmentFallbackImage;
}
