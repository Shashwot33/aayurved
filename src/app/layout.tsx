import type { Metadata } from "next";
import { connection } from "next/server";
import { brandName, homeDescription, homeTitle } from "@/lib/site-metadata";
import Navbar from "@/components/layout/navbar/Navbar";
import Footer from "@/components/layout/Footer";
import { primaryNav } from "@/components/layout/navbar/navData";
import "./globals.css";
import "./palette.css";
import "./typography.css";
import "./buttons.css";
import MotionProvider from "@/components/motion/MotionProvider";
import { fontClassName } from "@/lib/fonts";

export const metadata: Metadata = {
  title: {
    default: homeTitle,
    template: `%s | ${brandName}`,
  },
  description: homeDescription,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  return (
    <html lang="en" className={`h-full antialiased ${fontClassName}`}>
      <body className="flex min-h-full flex-col">
        <MotionProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-3 focus:font-semibold focus:text-primary"
          >
            Skip to content
          </a>
          <Navbar primaryNav={primaryNav} />
          <main id="main-content" tabIndex={-1} className="grow">
            {children}
          </main>
          <Footer />
        </MotionProvider>
      </body>
    </html>
  );
}
