import Footer from "./Footer";
import Navbar from "./Navbar";
import Pointer from "./Pointer";
import Pixels from "./Pixels";
import SmoothScroll from "./SmoothScroll";
import { DAYLIGHT_SCRIPT } from "@/app/lib/daylightScript";
import type { Lang } from "@/app/lib/lang";
import { getPixelIds } from "@/app/lib/settings";

/** What every public page shares, in either language. */
export default async function SiteShell({ lang, fonts, children }: { lang: Lang; fonts: string; children: React.ReactNode }) {
  const pixels = await getPixelIds();
  return (
    <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`site ${fonts} min-h-screen bg-paper text-ink`}>
      <script dangerouslySetInnerHTML={{ __html: DAYLIGHT_SCRIPT }} />
      <a href="#main" className="fixed start-4 top-3 z-[120] -translate-y-24 bg-teal px-5 py-3 font-semibold text-on-teal focus:translate-y-0">
        {lang === "ar" ? "ادخل على المحتوى" : "Skip to content"}
      </a>
      <SmoothScroll />
      <Pointer />
      <Navbar lang={lang} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer lang={lang} />
      <Pixels ids={pixels} />
    </div>
  );
}
