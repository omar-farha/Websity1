"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { swap, to, type Lang } from "@/app/lib/lang";
import DayNight from "./DayNight";
import Logo from "./Logo";

const ITEMS = [
  { id: "work", en: "Work", ar: "شغلنا", href: "/work", sections: ["featured"] },
  { id: "studio", en: "How we work", ar: "بنشتغل إزاي", href: "/#studio", sections: ["studio"] },
  { id: "contact", en: "Contact", ar: "كلمنا", href: "/#contact", sections: ["contact"] },
];
const T = {
  en: { home: "Websity home", main: "Main", menu: "Menu", close: "Close", start: "Start a project" },
  ar: { home: "Websity، الرئيسية", main: "القايمة الرئيسية", menu: "القايمة", close: "اقفل", start: "ابدأ مشروعك" },
};
const isHome = (pathname: string) => pathname === "/" || pathname === "/ar";

/** Which nav item the visitor is currently inside, on any page. */
function useActiveItem(pathname: string) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!isHome(pathname)) {
      setActive(/\/(work|projects)/.test(pathname) ? "work" : null);
      return;
    }
    setActive(null);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id;
          setActive(ITEMS.find((item) => item.sections.includes(id))?.id ?? null);
        }
      },
      // A thin band across the middle of the window decides.
      { rootMargin: "-45% 0px -54% 0px" }
    );
    for (const id of ["top", ...ITEMS.flatMap((item) => item.sections)]) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [pathname]);

  return active;
}

export default function Navbar({ lang }: { lang: Lang }) {
  const t = T[lang];
  const pathname = usePathname();
  const active = useActiveItem(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // The wrapper carries the language; <html> follows it for browser tools.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // A native modal dialog brings focus trapping and Escape for free.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)");
    const close = () => wide.matches && setOpen(false);
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
        scrolled || isHome(pathname) ? "bg-paper/80 backdrop-blur-md" : "bg-gradient-to-b from-paper/70 to-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between px-5 md:px-10">
        <Link href={to(lang, "/")} aria-label={t.home} className="-m-2 p-2">
          <Logo />
        </Link>

        <div className="flex items-center gap-1 md:gap-4">
        <nav aria-label={t.main} className="hidden md:block">
          <ul className="flex items-center gap-1">
            {ITEMS.map((item) => (
              <li key={item.id}>
                <Link
                  href={to(lang, item.href)}
                  aria-current={active === item.id ? "true" : undefined}
                  className={`relative flex h-11 items-center px-4 transition-colors after:absolute after:inset-x-4 after:bottom-1.5 after:h-0.5 after:origin-left rtl:origin-right after:bg-teal after:transition-transform after:duration-300 hover:text-ink ${
                    active === item.id ? "text-ink after:scale-x-100" : "text-ink/70 after:scale-x-0"
                  }`}
                >
                  {item[lang]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <Link
          href={swap(pathname)}
          hrefLang={lang === "ar" ? "en" : "ar"}
          lang={lang === "ar" ? "en" : "ar"}
          className="inline-flex h-11 items-center px-2 font-semibold transition-colors hover:text-deep"
        >
          {lang === "ar" ? "English" : "عربي"}
        </Link>
        <DayNight label={lang === "ar" ? "الوضع الليلي" : "Night mode"} />

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="-me-3 h-11 px-3 font-semibold md:hidden"
        >
          {t.menu}
        </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-label={t.menu}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-mist text-ink backdrop:bg-transparent"
      >
        <div className="flex h-full flex-col overflow-y-auto px-5 pb-8">
          <div className="flex h-[72px] shrink-0 items-center justify-between">
            <Logo />
            <button type="button" onClick={() => setOpen(false)} className="-me-3 h-11 px-3 font-semibold">
              {t.close}
            </button>
          </div>
          <nav aria-label={t.menu} className="my-auto py-6">
            <ul>
              {ITEMS.map((item) => (
                <li key={item.id}>
                  <Link
                    href={to(lang, item.href)}
                    onClick={() => setOpen(false)}
                    aria-current={active === item.id ? "true" : undefined}
                    className={`wide block py-3 text-[clamp(2.5rem,13vw,4rem)] ${
                      active === item.id ? "text-deep" : ""
                    }`}
                  >
                    {item[lang]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link href={to(lang, "/#contact")} onClick={() => setOpen(false)} className="btn btn-primary cut w-full">
            {t.start}
          </Link>
        </div>
      </dialog>
    </header>
  );
}
