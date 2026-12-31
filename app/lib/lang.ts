export type Lang = "en" | "ar";

/** English lives at the root, Arabic under /ar. */
export const to = (lang: Lang, path: string) => (lang === "en" ? path : `/ar${path === "/" ? "" : path.replace(/^\/#/, "#")}`);

/** The same page in the other language. */
export const swap = (pathname: string) => (/^\/ar(\/|$)/.test(pathname) ? pathname.slice(3) || "/" : to("ar", pathname));

/** Tells search engines about both versions of a page. */
export const alternates = (lang: Lang, path: string) => ({
  canonical: to(lang, path),
  languages: { en: path, ar: to("ar", path), "x-default": path },
});
