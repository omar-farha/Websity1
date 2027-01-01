"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { CLIENTS } from "@/app/lib/clients";

/** The logos of real clients, passing by like shop signs. They hurry, and turn
 * around, with the visitor's own scrolling. */
export default function ClientSigns({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const row = ref.current;
    const pass = row?.getAnimations()[0];
    if (!row || !pass) return;
    let raf = 0;
    let y = window.scrollY;
    let pace = 1;
    const settle = () => {
      const moved = window.scrollY - y;
      y = window.scrollY;
      const rest = pace < 0 ? -1 : 1;
      pace += (Math.max(-9, Math.min(9, moved * 0.35)) || rest - pace) * 0.18;
      // played backwards it would stop at its first frame
      if (pace < 0 && Number(pass.currentTime) < 2000) pass.currentTime = Number(pass.currentTime) + 42000;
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
      <ul ref={ref} className="signs flex w-max gap-4 pr-4 md:gap-6 md:pr-6">
        {[...CLIENTS, ...CLIENTS].map((client, i) => (
          <li key={i} aria-hidden={i >= CLIENTS.length || undefined} className="shrink-0 overflow-hidden rounded-2xl border-2 border-[var(--edge)] transition-transform duration-200 hover:-translate-y-2 hover:-rotate-3">
            <Image src={`/logos/${client.file}.webp`} alt={i < CLIENTS.length ? client.name : ""} width={360} height={180} loading="lazy" className="h-[76px] w-[152px] md:h-[100px] md:w-[200px]" />
          </li>
        ))}
      </ul>
    </div>
  );
}
