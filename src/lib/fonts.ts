import localFont from "next/font/local";

const bellefair = localFont({
  src: "../../node_modules/@fontsource/bellefair/files/bellefair-latin-400-normal.woff2",
  weight: "400",
  variable: "--active-heading-font",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const albert_sans = localFont({
  src: "../../node_modules/@fontsource-variable/albert-sans/files/albert-sans-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--active-body-font",
  display: "swap",
  adjustFontFallback: "Arial",
});

const newsreader = localFont({
  src: [
    { path: "../../node_modules/@fontsource/newsreader/files/newsreader-latin-500-normal.woff2", weight: "500" },
  ],
  variable: "--active-heading-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

const figtree = localFont({
  src: "../../node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--active-body-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

const marcellus = localFont({
  src: [
    { path: "../../node_modules/@fontsource/marcellus/files/marcellus-latin-400-normal.woff2", weight: "400" },
  ],
  variable: "--active-heading-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

const mulish = localFont({
  src: "../../node_modules/@fontsource-variable/mulish/files/mulish-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--active-body-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

const dm_serif_display = localFont({
  src: [
    { path: "../../node_modules/@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2", weight: "400" },
  ],
  variable: "--active-heading-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

const dm_sans = localFont({
  src: "../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--active-body-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

const gilda_display = localFont({
  src: [
    { path: "../../node_modules/@fontsource/gilda-display/files/gilda-display-latin-400-normal.woff2", weight: "400" },
  ],
  variable: "--active-heading-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

const hanken_grotesk = localFont({
  src: "../../node_modules/@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--active-body-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

const cormorant_garamond = localFont({
  src: [
    { path: "../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2", weight: "500" },
  ],
  variable: "--active-heading-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

const manrope = localFont({
  src: "../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--active-body-font",
  display: "swap",
  preload: false,
  adjustFontFallback: "Arial",
});

const FONT_PRESETS = {
  "bellefair-albert-sans": { heading: bellefair, body: albert_sans, weight: 400 },
  "newsreader-figtree": { heading: newsreader, body: figtree, weight: 500 },
  "marcellus-mulish": { heading: marcellus, body: mulish, weight: 400 },
  "dm-serif-dm-sans": { heading: dm_serif_display, body: dm_sans, weight: 400 },
  "gilda-hanken": { heading: gilda_display, body: hanken_grotesk, weight: 400 },
  "cormorant-manrope": { heading: cormorant_garamond, body: manrope, weight: 500 },
} as const;

export const ACTIVE_FONT_PRESET: keyof typeof FONT_PRESETS = "bellefair-albert-sans";
const active = FONT_PRESETS[ACTIVE_FONT_PRESET];
export const fontClassName = `${active.heading.variable} ${active.body.variable} heading-weight-${active.weight}`;
