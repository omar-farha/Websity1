// Contact details and small helpers shared by the public site's sections.

export const WHATSAPP_URL = `https://wa.me/201141412551?text=${encodeURIComponent(
  "Hi Websity, I'd like to talk about a website."
)}`;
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

/** A same-origin, sensibly sized copy of a screenshot via Next's optimizer.
 * Used where a plain URL is needed, such as textures in the 3D scene. */
export function optimizedImage(src: string, width: 640 | 828 | 1080 | 1200) {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}
