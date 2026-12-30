"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { smooth } from "@/app/lib/lenis";

/** Eased wheel scrolling (native on touch, off for reduced motion) and the
 * progress line at the top of the window. */
export default function SmoothScroll() {
  const barRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const updateBar = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
    };
    updateBar();
    window.addEventListener("scroll", updateBar, { passive: true });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!reduced && fine) {
      smooth.current = new Lenis({ lerp: 0.12, autoRaf: true, anchors: true, stopInertiaOnNavigate: true });
    }

    return () => {
      window.removeEventListener("scroll", updateBar);
      smooth.current?.destroy();
      smooth.current = null;
    };
  }, []);

  // Lenis caches the page height; a new page needs a fresh one.
  useEffect(() => {
    smooth.current?.resize();
  }, [pathname]);

  return (
    <div
      ref={barRef}
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[95] h-[2px] origin-left bg-teal"
      style={{ transform: "scaleX(0)" }}
    />
  );
}
