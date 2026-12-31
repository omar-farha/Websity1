import type { Metadata } from "next";
import WorkPage from "@/app/components/work/WorkPage";
import { alternates } from "@/app/lib/lang";

export const metadata: Metadata = {
  title: "All projects",
  description: "Every website, online store and platform in the Websity portfolio, with links to the live sites.",
  alternates: alternates("en", "/work"),
};

export default function Page() {
  return <WorkPage lang="en" />;
}
