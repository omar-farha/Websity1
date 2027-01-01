"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { ClientLogo } from "@/app/lib/clients";

/** The logos of real clients, rolling by like coins. They hurry, and turn
 * around, with the visitor's own scrolling. */
export default function ClientSigns({ logos, className = "" }: { logos: ClientLogo[]; className?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  // the row is two equal halves, each wider than any screen
  const times = Math.ceil(18 / logos.length);
  const half = Array.from({ length: times }, () => logos).flat();

  useEffect(() => {
    const row = ref.current;
    const pass = row?.getAnimations()[0];
    if (!row || !pass) return;
    const round = Number(pass.effect!.getTiming().duration);
    let raf = 0;
    let y = window.scrollY;
    let pace = 1;
    const settle = () => {
      const moved = window.scrollY - y;
      y = window.scrollY;
      const rest = pace < 0 ? -1 : 1;
      pace += (Math.max(-9, Math.min(9, moved * 0.35)) || rest - pace) * 0.18;
      // played backwards it would stop at its first frame
      if (pace < 0 && Number(pass.currentTime) < 2000) pass.currentTime = Number(pass.currentTime) + round;
      pass.playbackRate = pace;
      raf = moved || Math.abs(pace - rest) > 0.05 ? requestAnimationFrame(settle) : 0;
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(settle);
    };
    const seen = new IntersectionObserver(([entry]) => {
      y = window.scrollY;
      if (entry.isIntersecting) window.addEventListener("scroll", onScroll, { passive: true });
      else window.removeEventListener("scroll", onScroll);
    });
    seen.observe(row.parentElement!);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div dir="ltr" className={`overflow-hidden py-3 ${className}`}>
      <ul ref={ref} style={{ animationDuration: `${half.length * 3}s` }} className="signs flex w-max gap-4 pr-4 md:gap-7 md:pr-7">
        {[...half, ...half].map((client, i) => (
          <li key={i} aria-hidden={i >= logos.length || undefined} className="shrink-0 overflow-hidden rounded-full border-2 border-[var(--edge)] transition-transform duration-200 hover:-translate-y-2 hover:-rotate-6">
            <Image src={client.src} alt={i < logos.length ? client.name : ""} width={264} height={264} loading="lazy" className="h-[104px] w-[104px] object-cover md:h-[148px] md:w-[148px]" />
          </li>
        ))}
      </ul>
    </div>
  );
}
