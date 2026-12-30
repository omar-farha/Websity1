import type { Metadata } from "next";
import CityHome from "@/app/components/home/CityHome";

// One of the homepage designs being compared; see app/lib/look.ts.
export const metadata: Metadata = { title: "City, white", robots: { index: false, follow: false } };

export default function Page() {
  return <CityHome />;
}
