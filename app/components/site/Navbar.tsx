"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HOMES, useHome, within } from "@/app/lib/look";
import DayNight from "./DayNight";
import Logo from "./Logo";

const ITEMS = [
  { label: "Work", href: "/work", sections: ["featured", "all-work"] },
  { label: "Studio", href: "/#studio", sections: ["studio", "process"] },
  { label: "Services", href: "/#services", sections: ["services"] },
  { label: "Contact", href: "/#contact", sections: ["start", "contact"] },
];

/** Which nav item the visitor is currently inside, on any page. */
function useActiveItem(pathname: string) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!(pathname in HOMES)) {
      setActive(pathname.startsWith("/work") || pathname.startsWith("/projects") ? "Work" : null);
      return;
    }
    setActive(null);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id;
          setActive(ITEMS.find((item) => item.sections.includes(id))?.label ?? null);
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

export default function Navbar() {
  const pathname = usePathname();
  const active = useActiveItem(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const home = useHome();
  const inHome = (href: string) => within(home, href);
  const dialogRef = useRef<HTMLDialogElement>(null);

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
        scrolled || pathname === "/city" ? "bg-paper/80 backdrop-blur-md" : "bg-gradient-to-b from-paper/70 to-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between px-5 md:px-10">
        <Link href={home} aria-label="Websity home" className="-m-2 p-2">
          <Logo />
        </Link>

        <div className="flex items-center gap-2 md:gap-4">
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {ITEMS.map((item) => (
              <li key={item.label}>
                <Link
                  href={inHome(item.href)}
                  aria-current={active === item.label ? "true" : undefined}
                  className={`relative flex h-11 items-center px-4 transition-colors after:absolute after:inset-x-4 after:bottom-1.5 after:h-0.5 after:origin-left after:bg-teal after:transition-transform after:duration-300 hover:text-ink ${
                    active === item.label ? "text-ink after:scale-x-100" : "text-ink/70 after:scale-x-0"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {home === "/city" && <DayNight />}

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="-mr-3 h-11 px-3 font-semibold md:hidden"
        >
          Menu
        </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-full max-w-none bg-mist text-ink backdrop:bg-transparent"
      >
        <div className="flex h-full flex-col overflow-y-auto px-5 pb-8">
          <div className="flex h-[72px] shrink-0 items-center justify-between">
            <Logo />
            <button type="button" onClick={() => setOpen(false)} className="-mr-3 h-11 px-3 font-semibold">
              Close
            </button>
          </div>
          <nav aria-label="Mobile" className="my-auto py-6">
            <ul>
              {ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={inHome(item.href)}
                    onClick={() => setOpen(false)}
                    aria-current={active === item.label ? "true" : undefined}
                    className={`wide block py-3 text-[clamp(2.5rem,13vw,4rem)] ${
                      active === item.label ? "text-deep" : ""
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link href={inHome("/#contact")} onClick={() => setOpen(false)} className="btn btn-primary cut w-full">
            Start a project
          </Link>
        </div>
      </dialog>
    </header>
  );
}
