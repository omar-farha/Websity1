import type { Metadata } from "next";
import CityHome from "@/app/components/city/CityHome";

// One of the homepage designs being compared; see app/lib/look.ts.
export const metadata: Metadata = { title: "City", robots: { index: false, follow: false } };

export default function Page() {
  return <CityHome />;
}
