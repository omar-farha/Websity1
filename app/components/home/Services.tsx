"use client";

import { useEffect, useId, useRef, useState } from "react";
import { VISUALS } from "./ServiceVisuals";

const SERVICES = [
  { title: "Website Design", text: "A look that belongs to you, drawn screen by screen before any code is written." },
  { title: "Web Development", text: "Fast, sturdy websites that work on every phone, tablet and desktop." },
  { title: "E-commerce", text: "Online stores and Shopify shops where browsing, bag and checkout feel easy." },
  { title: "Custom Platforms", text: "Booking, listings, accounts and payments, shaped around how you work." },
  { title: "Dashboards & Systems", text: "One place to run orders, clients, content and money." },
  { title: "Digital Experiences", text: "3D, motion and interaction for the moments people should remember." },
] as const;

/** Six capabilities, one stage. On wide screens scrolling walks through them;
 * hovering, focusing or tapping a service picks it directly. Every description
 * stays readable throughout. */
export default function Services() {
  const [active, setActive] = useState(0);
  const id = useId();
  const Visual = VISUALS[active];
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    let last = -1;
    const onScroll = () => {
      const box = sectionRef.current?.getBoundingClientRect();
      if (!box || !wide.matches || box.top > window.innerHeight || box.bottom < 0) return;
      const progress = -box.top / Math.max(1, box.height - window.innerHeight);
      const step = Math.min(SERVICES.length - 1, Math.max(0, Math.floor(progress * SERVICES.length)));
      // Only a new step moves the stage, so a picked service stays put.
      if (step !== last) setActive(step);
      last = step;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section ref={sectionRef} id="services" data-anchor className="relative z-10 bg-navy px-5 py-20 md:px-10 md:py-32">
      <div className="mx-auto grid max-w-[1520px] gap-x-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] xl:gap-x-24">
        <div>
          <h2 className="wide text-[clamp(2.25rem,5vw,5.25rem)]">What we create</h2>
          <ul className="mt-10 md:mt-14">
            {SERVICES.map((service, i) => {
              const on = i === active;
              const Inline = VISUALS[i];
              return (
                <li key={service.title} className="border-t border-line last:border-b">
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-controls={`${id}-stage`}
                    onClick={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onPointerMove={(e) => e.pointerType === "mouse" && (e.movementX || e.movementY) && setActive(i)}
                    className="relative block w-full py-5 pr-10 text-left lg:min-h-[21svh] lg:pr-0"
                  >
                    <span
                      className={`absolute -top-px left-0 h-0.5 w-full origin-left bg-teal transition-transform duration-500 ${
                        on ? "scale-x-100" : "scale-x-0"
                      }`}
                      aria-hidden
                    />
                    <span
                      className={`semi-wide block text-2xl transition-colors duration-300 md:text-[1.75rem] ${
                        on ? "text-bone" : "text-bone/65"
                      }`}
                    >
                      {service.title}
                    </span>
                    {!on && (
                      <span className="absolute right-1 top-5 text-2xl leading-none text-teal lg:hidden" aria-hidden>
                        +
                      </span>
                    )}
                    <span className="mt-1.5 block max-w-[52ch] text-bone/70">{service.text}</span>
                  </button>
                  {on && (
                    <div className="pb-6 lg:hidden">
                      <div className="cut cut-lg relative aspect-[4/3] overflow-hidden bg-ink">
                        <Inline />
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="hidden lg:block">
          <div id={`${id}-stage`} className="cut cut-lg sticky top-24 h-[min(calc(100svh-8rem),760px)] overflow-hidden bg-ink">
            <div key={active} className="appear absolute inset-0">
              <Visual />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
