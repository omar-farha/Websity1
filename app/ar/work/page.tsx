import type { Metadata } from "next";
import WorkPage from "@/app/components/work/WorkPage";
import { alternates } from "@/app/lib/lang";

export const metadata: Metadata = {
  title: "كل المشاريع",
  description: "كل المواقع والمتاجر والمنصات اللي Websity عملتها، ومعاها لينكات المواقع نفسها.",
  alternates: alternates("ar", "/work"),
};

export default function Page() {
  return <WorkPage lang="ar" />;
}
