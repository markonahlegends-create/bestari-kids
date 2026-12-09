import type { Metadata } from "next";
import {shareMetadata} from "@/lib/share-metadata";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/fraunces/500.css";
import "@fontsource/fraunces/600.css";
import "./globals.css";
import MobileNav from "./components/mobile-nav";
import SiteFrame from "./components/site-frame";
import "./heritage.css";
import "./studio.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://bestari-kids.vercel.app"),
  ...shareMetadata('/', 'Bestari Kids — Ruang apresiasi seni dan budaya', 'Majalah digital seni, cerita, dan budaya. Berkarya dan bersenang-senang bersama Bestari Kids.'),
  robots: { index: false, follow: false, nocache: true },
  applicationName: "Bestari Kids",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{url: "/favicon.ico"}, {url: "/brand/icon-192.png", sizes: "192x192", type: "image/png"}], apple: [{url: "/brand/apple-touch-icon.png", sizes: "180x180"}] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body><SiteFrame>{children}</SiteFrame><MobileNav/></body>
    </html>
  );
}
