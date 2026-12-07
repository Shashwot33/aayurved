export const baseURL = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3128";

export const therapies = [
  ["ayurvedic-massage", "Ayurvedic Massage", "1,200"],
  ["ayurvedic-massage-herbal-steam", "Ayurvedic Massage + Herbal Steam", "1,500"],
  ["potli-massage-therapy", "Potli Massage Therapy", "2,000"],
  ["ayurvedic-facial", "Ayurvedic Facial", "1,500"],
  ["acupuncture", "Acupuncture", "500"],
  ["detox-foot-spa", "Detox Foot Spa", "300"],
  ["ayurvedic-massage-with-therapy-cupping-tens", "Ayurvedic Massage with Therapy (Cupping, Tens)", "1,500"],
  ["single-herbal-steam", "Single Herbal Steam", "500"],
  ["sauna-steam-single", "Sauna/Steam (Single)", "800"],
  ["sauna-steam-group", "Sauna/Steam (Group)", "500"],
  ["head-massage-shiro-dhara", "Head Massage + Shiro-Dhara", "700"],
  ["basti-tens-cupping-whole-body-steam", "Basti + Tens/Cupping + Whole-body + Steam", "2,000"],
  ["leech-therapy", "Leech Therapy", "500"],
  ["kothi-musa-khil", "Kothi/Musa/Khil", "500"],
];

export const packages = [
  ["shiro-dhara-seven-day", "Shiro-Dhara", "8,500"],
  ["matra-basti-one-week", "Matra Basti", "7,500"],
  ["ayurvedic-massage-sauna-steam", "Ayurvedic Massage + Sauna/Steam", "1,700"],
];

export const details = [
  ...therapies.map(([slug, name, price]) => ["/services/therapies/" + slug, name, price]),
  ...packages.map(([slug, name, price]) => ["/services/packages/" + slug, name, price]),
];

export const blogSlugs = [
  "getting-to-know-ayurveda",
  "the-three-doshas-in-ayurvedic-thought",
  "vata-in-ayurvedic-tradition",
  "pitta-in-ayurvedic-tradition",
  "kapha-in-ayurvedic-tradition",
  "abhyanga-and-traditional-oil-massage",
  "panchakarma-as-a-traditional-program",
  "shirodhara-a-traditional-forehead-treatment",
  "swedana-and-traditional-warmth-practices",
  "turmeric-in-food-and-tradition",
  "ashwagandha-traditional-use-and-caution",
  "triphala-a-traditional-herbal-formulation",
];

export const published = [
  "/", "/about", "/membership", "/contact", "/reviews", "/blog",
  "/services/therapies", "/services/packages", "/credentials",
  ...["vamana", "virechana", "basti", "nasya", "raktamokshana"].map((slug) => `/services/panchakarma/${slug}`),
  ...details.map(([path]) => path),
  ...blogSlugs.map((slug) => `/blog/${slug}`),
];
