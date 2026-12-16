import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource-variable/inter";
import "lenis/dist/lenis.css";
import "./globals.css";
import { Experience } from "@/components/Experience";
import { Nav, Footer } from "@/components/ui/Nav";
import "./studio.css";

export const metadata: Metadata = {
  title: "Maison Aurelle — Commercial Interiors",
  description:
    "Interior design for offices, reception areas and commercial buildings by Maison Aurelle.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body id="top">
        <a className="sr-only focus:not-sr-only fixed z-50 bg-stone-900 p-3" href="#main">
          Skip to content
        </a>
        <Experience />
        <Nav />
        {children}
        <Footer />
      </body>
    </html>
  );
}
