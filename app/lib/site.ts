import type { Lang } from "./lang";

// Contact details and small helpers shared by the public site's sections.

const HELLO = { en: "Hi Websity, I'd like to talk about a website.", ar: "أهلاً Websity، عايز أعمل موقع." };
export const whatsapp = (lang: Lang) => `https://wa.me/201141412551?text=${encodeURIComponent(HELLO[lang])}`;
export const PHONE_DISPLAY = "+20 114 141 2551";
export const SITE_URL = "https://www.websity.org";
export const INSTAGRAM_URL = "https://www.instagram.com/websity_dev";
export const LINKEDIN_URL = "https://linkedin.com/company/websity-dev";

export function hostOf(url: string | null) {
  if (!url) return null;
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return null;
  }
}
