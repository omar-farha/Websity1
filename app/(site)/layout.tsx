import { Archivo } from "next/font/google";
import Footer from "@/app/components/site/Footer";
import Navbar from "@/app/components/site/Navbar";
import Pixels from "@/app/components/site/Pixels";
import SmoothScroll from "@/app/components/site/SmoothScroll";
import { DAYLIGHT_SCRIPT } from "@/app/lib/daylightScript";
import { getPixelIds } from "@/app/lib/settings";

// The public site's single typeface, loaded with its width axis so one file
// covers both the expanded display cut and normal body copy.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const pixels = await getPixelIds();

  return (
    <div className={`site ${archivo.variable} min-h-screen bg-paper text-ink`}>
      <script dangerouslySetInnerHTML={{ __html: DAYLIGHT_SCRIPT }} />
      <a
        href="#main"
        className="fixed left-4 top-3 z-[120] -translate-y-24 bg-teal px-5 py-3 font-semibold text-on-teal focus:translate-y-0"
      >
        Skip to content
      </a>
      <SmoothScroll />
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
      <Pixels ids={pixels} />
    </div>
  );
}
