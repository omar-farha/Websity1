import { Archivo, Alexandria } from "next/font/google";
import SiteShell from "@/app/components/site/SiteShell";

// Loaded with its width axis, so one file covers both the expanded display cut
// and normal body copy.
const archivo = Archivo({ variable: "--font-latin", subsets: ["latin"], axes: ["wdth"] });
// Only for the Arabic on street plates and the language switch.
const alexandria = Alexandria({ variable: "--font-arabic", subsets: ["arabic"], preload: false });

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteShell lang="en" fonts={`${archivo.variable} ${alexandria.variable}`}>
      {children}
    </SiteShell>
  );
}
