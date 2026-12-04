import type { Metadata } from "next";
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
  openGraph: {
    type: "website", locale: "id_ID", siteName: "Bestari Kids",
    title: "Bestari Kids — Karya kecil, cerita besar.",
    description: "Ruang apresiasi seni, sastra dan budaya pelajar. Berkarya dan bersenang-senang.",
    images: [{url: "/share-image", width: 1200, height: 630, alt: "Bestari Kids — Ruang apresiasi seni dan budaya"}],
  },
  twitter: {card: "summary_large_image", title: "Bestari Kids — Karya kecil, cerita besar.", description: "Ruang apresiasi seni, sastra dan budaya pelajar.", images: ["/share-image"]},
  title: "Bestari Kids — Ruang apresiasi seni dan budaya",
  description:
    "BERKARYA DAN BERSENANG-SENANG. Galeri seni, sastra, dan budaya pelajar.",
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
