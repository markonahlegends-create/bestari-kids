import type { Metadata } from "next";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/fraunces/500.css";
import "@fontsource/fraunces/600.css";
import "./globals.css";
import MobileNav from "./components/mobile-nav";

export const metadata: Metadata = {
  title: "Bestari Kids — Ruang apresiasi seni dan budaya",
  description:
    "BERKARYA DAN BERSENANG-SENANG. Galeri seni, sastra, dan budaya pelajar.",
  robots: { index: false, follow: false, nocache: true },
  applicationName: "Bestari Kids",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}<MobileNav/></body>
    </html>
  );
}
