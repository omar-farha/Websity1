"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// While several homepage designs are being compared, the shared pages (all
// projects, case studies) keep the look of the one the visitor came from, and
// the menu leads back to it. Once one is chosen, this file and its uses go.
export const HOMES = { "/": "", "/city": "city", "/black": "black" } as const;
type Home = keyof typeof HOMES;

const KEY = "websity-look";
const isHome = (path: string | null): path is Home => path !== null && path in HOMES;

/** The homepage design this visitor is looking at. */
export function useHome(): Home {
  const pathname = usePathname();
  const [remembered, setRemembered] = useState<Home>("/");

  useEffect(() => {
    let home: Home = "/";
    try {
      if (isHome(pathname)) sessionStorage.setItem(KEY, pathname);
      const saved = sessionStorage.getItem(KEY);
      if (isHome(saved)) home = saved;
    } catch {
      // Storage can be blocked; the first design is then used throughout.
    }
    setRemembered(home);
    document.documentElement.dataset.look = HOMES[isHome(pathname) ? pathname : home];
  }, [pathname]);

  return isHome(pathname) ? pathname : remembered;
}

/** "/#contact" on the design being viewed. */
export const within = (home: Home, href: string) =>
  href === "/" ? home : href.startsWith("/#") ? href.replace("/", home) : href;
