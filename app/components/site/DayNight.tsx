"use client";

import { setNight, useNight } from "@/app/lib/daylight";

/** Turns the street's lights on and off. */
export default function DayNight({ label }: { label: string }) {
  const night = useNight();
  return (
    <button
      type="button"
      onClick={() => setNight(!night)}
      aria-pressed={night}
      className="group flex h-11 items-center px-1"
    >
      <span className="sr-only">{label}</span>
      <span className="relative block h-8 w-[60px] rounded-full bg-ink/12 transition-colors group-hover:bg-ink/20" aria-hidden>
        <span className="absolute start-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-paper text-ink shadow-[0_1px_4px_rgb(7_25_30/0.25)] transition-transform duration-500 [[data-night]_&]:translate-x-7 [[data-night]_&]:rtl:-translate-x-7">
          <svg viewBox="0 0 24 24" className="h-4 w-4 [[data-night]_&]:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />
          </svg>
          <svg viewBox="0 0 24 24" className="hidden h-4 w-4 [[data-night]_&]:block" fill="currentColor">
            <path d="M20 14.6A8.5 8.5 0 0 1 9.4 4a8.5 8.5 0 1 0 10.6 10.6Z" />
          </svg>
        </span>
      </span>
    </button>
  );
}
