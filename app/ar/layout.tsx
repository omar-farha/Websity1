import type { Metadata } from "next";
import { Alexandria } from "next/font/google";
import SiteShell from "@/app/components/site/SiteShell";

const alexandria = Alexandria({ variable: "--font-arabic", subsets: ["arabic", "latin"] });

export const metadata: Metadata = {
  title: { absolute: "Websity | تصميم وبرمجة مواقع", template: "%s | Websity" },
  description: "Websity ستوديو ديجيتال مستقل. بنصمم ونبرمج مواقع ومتاجر أونلاين ومنصات وداشبورد.",
  openGraph: { type: "website", siteName: "Websity", locale: "ar_EG" },
};

export default function ArabicLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell lang="ar" fonts={alexandria.variable}>
      {children}
    </SiteShell>
  );
}
