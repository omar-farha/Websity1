"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CITY_VISUALS, BLACK_VISUALS, VISUALS } from "./ServiceVisuals";

const SERVICES = [
  { title: "Website Design", text: "A look that belongs to you, drawn screen by screen before any code is written." },
  { title: "Web Development", text: "Fast, sturdy websites that work on every phone, tablet and desktop." },
  { title: "E-commerce", text: "Online stores and Shopify shops where browsing, bag and checkout feel easy." },
  { title: "Custom Platforms", text: "Booking, listings, accounts and payments, shaped around how you work." },
  { title: "Dashboards & Systems", text: "One place to run orders, clients, content and money." },
  { title: "Digital Experiences", text: "3D, motion and interaction for the moments people should remember." },
] as const;

/** Six capabilities, one stage. Scrolling walks through them on every screen:
 * the stage sits beside the list on wide ones and stays above it on phones.
 * Hovering, focusing or tapping a service picks it directly. */
export default function Services({ scene = "hall" }: { scene?: "hall" | "hall-black" | "city" }) {
  const visuals = { hall: VISUALS, city: CITY_VISUALS, "hall-black": BLACK_VISUALS }[scene];
  const [active, setActive] = useState(0);
  const id = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    let last = -1;
    const onScroll = () => {
      const box = sectionRef.current?.getBoundingClientRect();
      if (!box || box.top > window.innerHeight || box.bottom < 0) return;
      let step: number;
      if (wide.matches) {
        const progress = -box.top / Math.max(1, box.height - window.innerHeight);
        step = Math.floor(progress * SERVICES.length);
      } else {
        // The service being read is the last one to have risen near the stage.
        const under = stageRef.current?.getBoundingClientRect().bottom ?? 0;
        const line = under + (window.innerHeight - under) * 0.45;
        const rows = [...(listRef.current?.children ?? [])];
        step = rows.filter((row) => row.getBoundingClientRect().top < line).length - 1;
      }
      step = Math.min(SERVICES.length - 1, Math.max(0, step));
      // Only a new step moves the stage, so a picked service stays put.
      if (step !== last) setActive(step);
      last = step;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section ref={sectionRef} id="services" data-anchor className="relative z-10 bg-mist px-5 py-20 md:px-10 md:py-32">
      <div className="mx-auto flex max-w-[1520px] flex-col gap-x-16 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:gap-x-24">
        <div className="contents lg:block">
          <h2 className="wide text-[clamp(2.25rem,5vw,5.25rem)]">What we create</h2>
          <ul ref={listRef} className="order-3 lg:mt-14">
            {SERVICES.map((service, i) => {
              const on = i === active;
              return (
                <li key={service.title} className="border-t border-line last:border-b max-lg:min-h-[32svh] max-lg:first:border-t-0">
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-controls={`${id}-stage`}
                    onClick={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onPointerMove={(e) => e.pointerType === "mouse" && (e.movementX || e.movementY) && setActive(i)}
                    className="relative block w-full py-5 text-left lg:min-h-[21svh]"
                  >
                    <span
                      className={`absolute -top-px left-0 h-0.5 w-full origin-left bg-teal transition-transform duration-500 ${
                        on ? "scale-x-100" : "scale-x-0"
                      }`}
                      aria-hidden
                    />
                    <span
                      className={`semi-wide block text-2xl transition-colors duration-300 md:text-[1.75rem] ${
                        on ? "text-ink" : "text-ink/65"
                      }`}
                    >
                      {service.title}
                    </span>
                    <span className="mt-1.5 block max-w-[52ch] text-ink/70">{service.text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* On phones it covers the strip under the navbar too, so the list
            disappears cleanly behind it. */}
        <div
          ref={stageRef}
          className="order-2 max-lg:sticky max-lg:top-0 max-lg:z-10 max-lg:-mx-5 max-lg:bg-mist max-lg:px-5 max-lg:pb-3 max-lg:pt-[84px] md:max-lg:-mx-10 md:max-lg:px-10"
        >
          <div
            id={`${id}-stage`}
            className="cut cut-lg relative [container-type:inline-size] h-[min(75vw,40svh)] overflow-hidden bg-paper lg:sticky lg:top-24 lg:h-[min(calc(100svh-8rem),760px)]"
          >
            {/* The next visual waits, loaded, behind the current one. */}
            {visuals.map(
              (Visual, i) =>
                (i === active || i === active + 1) && (
                  <div key={i} className={`absolute inset-0 ${i === active ? "appear" : "invisible"}`}>
                    <Visual />
                  </div>
                )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
