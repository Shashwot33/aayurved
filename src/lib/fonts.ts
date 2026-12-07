import localFont from "next/font/local";

const bellefair = localFont({
  src: "../../node_modules/@fontsource/bellefair/files/bellefair-latin-400-normal.woff2",
  weight: "400",
  variable: "--active-heading-font",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const albertSans = localFont({
  src: "../../node_modules/@fontsource-variable/albert-sans/files/albert-sans-latin-wght-normal.woff2",
  weight: "400 700",
  variable: "--active-body-font",
  display: "swap",
  adjustFontFallback: "Arial",
});

export const fontClassName = `${bellefair.variable} ${albertSans.variable} heading-weight-400`;
