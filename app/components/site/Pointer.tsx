"use client";

import { useEffect, useRef } from "react";

/** One listener for the whole page: cards marked `data-tilt` lean towards the
 * mouse, and anything marked `data-say` puts its word on a sticker beside it. */
export default function Pointer() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sticker = ref.current;
    if (!sticker || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    let raf = 0;
    let e: PointerEvent;
    let leaning: HTMLElement | null = null;
    const update = () => {
      raf = 0;
      const on = e.target as Element;
      const card = on.closest<HTMLElement>("[data-tilt]");
      if (leaning && leaning !== card) {
        leaning.style.removeProperty("--tx");
        leaning.style.removeProperty("--ty");
      }
      leaning = card;
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--tx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        card.style.setProperty("--ty", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      }
      const say = on.closest(".btn, button, input, header") ? undefined : on.closest<HTMLElement>("[data-say]")?.dataset.say;
      if (say) sticker.firstElementChild!.textContent = say;
      sticker.dataset.on = String(Boolean(say));
      sticker.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`;
    };
    const onMove = (event: PointerEvent) => {
      e = event;
      raf ||= requestAnimationFrame(update);
    };
    const onLeave = () => (sticker.dataset.on = "false");
    // the page moved on under a resting mouse
    document.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onLeave, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden data-on="false" className="say">
      <span className="sticker" />
    </div>
  );
}
