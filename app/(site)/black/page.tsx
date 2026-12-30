import type { Metadata, Viewport } from "next";
import HallHome from "@/app/components/home/HallHome";

// One of the homepage designs being compared; see app/lib/look.ts.
export const metadata: Metadata = { title: "Hall, black", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#05090c" };

export default function Page() {
  return <HallHome black />;
}
