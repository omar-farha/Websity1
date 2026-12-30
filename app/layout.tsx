import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SITE_URL } from "./lib/site";
import "./globals.css";

// Used by the dashboard only, whose dialogs render straight into <body>. Not
// preloaded, so public pages never download them.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], preload: false });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Websity | Website design and development studio",
    template: "%s | Websity",
  },
  description:
    "Websity is an independent digital studio. We design and build websites, online stores, custom platforms and dashboards.",
  openGraph: { type: "website", siteName: "Websity", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The visitor's day or night choice is put on <html> before React starts.
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>{children}</body>
    </html>
  );
}
