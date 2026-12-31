import type { Metadata } from "next";
import Home from "@/app/components/home/Home";
import { alternates } from "@/app/lib/lang";

export const metadata: Metadata = { alternates: alternates("ar", "/") };

export default function Page() {
  return <Home lang="ar" />;
}
