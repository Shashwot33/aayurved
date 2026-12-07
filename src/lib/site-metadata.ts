import type { Metadata } from "next";

export const brandName = "Kanchan Ayurvedic Upachar Kendra";
export const homeTitle = `${brandName} | Ayurvedic Wellness`;
export const homeDescription =
  "Explore Ayurvedic therapies, wellness treatments, and treatment packages at Kanchan Ayurvedic Upachar Kendra in Madhyapur Thimi–4, Bhaktapur, Nepal.";

function getSiteOrigin(value: string | undefined): string | undefined {
  if (!value) return undefined;

  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      url.pathname === "/" &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.search &&
      !url.hash &&
      /[a-z]$/i.test(url.hostname) &&
      url.hostname.includes(".") &&
      !/\.(localhost|local|test|invalid|example)$/i.test(url.hostname)
    ) {
      return url.origin;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

// Set SITE_URL in the production build environment after confirming the public origin.
export const siteOrigin = getSiteOrigin(process.env.SITE_URL);

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const url = siteOrigin ? new URL(path, siteOrigin) : undefined;
  const shareTitle = path === "/" ? title : `${title} | ${brandName}`;
  const image = siteOrigin
    ? {
        url: new URL("/images/kanchan-logo.png", siteOrigin),
        alt: "Kanchan Ayurvedic Upachar Kendra logo",
        width: 1320,
        height: 1312,
      }
    : undefined;

  return {
    title,
    description,
    ...(url && { alternates: { canonical: url } }),
    openGraph: {
      type: "website",
      siteName: brandName,
      title: shareTitle,
      description,
      ...(url && { url }),
      ...(image && { images: [image] }),
    },
    twitter: {
      card: "summary",
      title: shareTitle,
      description,
      ...(image && { images: [image] }),
    },
  };
}
