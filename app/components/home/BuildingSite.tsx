"use client";

import { useEffect, useRef, useState } from "react";
import type { Building } from "@/app/building/Building";
import { isNight, onDaylight } from "@/app/lib/daylight";
import type { Lang } from "@/app/lib/lang";
import { hostOf } from "@/app/lib/site";

const T = {
  en: {
    title: "Your site goes up like a building",
    now: "The one going up:",
    steps: [
      { title: "Discover", text: "We stake out the plot: what you need, who it's for, and what it has to do." },
      { title: "Design", text: "We draw it. You see every screen before anything is built." },
      { title: "Build", text: "It goes up floor by floor, with updates while we work." },
      { title: "Launch", text: "Doors open. We stay around after the opening." },
    ],
  },
  ar: {
    title: "موقعك بيتبني زي العمارة",
    now: "اللي بيتبني قدامك:",
    steps: [
      { title: "نسمعك", text: "بنحدد الأرض: محتاج إيه، ولمين، والموقع لازم يعمل إيه." },
      { title: "نرسم", text: "بنرسمه، وتشوف كل شاشة قبل ما نبني أي حاجة." },
      { title: "نبني", text: "بيطلع دور دور، وإنت متابع معانا." },
      { title: "نفتح", text: "الموقع ينزل لايف، وإحنا جنبك بعد الافتتاح." },
    ],
  },
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** How a site gets built, told by a building that goes up with the scroll. */
export default function BuildingSite({ lang, picture, live }: { lang: Lang; picture: string; live: string | null }) {
  const t = T[lang];
  const ref = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"waiting" | "on" | "off">("waiting");

  useEffect(() => {
    const site = ref.current;
    const canvas = canvasRef.current;
    if (!site || !canvas) return;
    let cancelled = false;
    let begun = false;
    let building: Building | null = null;
    const giveUp = () => {
      building?.dispose();
      building = null;
      if (!cancelled) setStatus("off");
    };
    const onScroll = () => {
      const view = window.innerHeight;
      const box = site.getBoundingClientRect();
      // each stage holds for a moment before the next begins
      const at = clamp(-box.top / Math.max(1, box.height - view)) * 3.6;
      const stage = Math.min(3, Math.floor(at));
      const step = Math.min(3, stage + clamp((at - stage - 0.25) / 0.6));
      site.dataset.step = String(Math.min(4, Math.round(step) + 1));
      building?.setStep(step);
      building?.setVisible(box.top < view && box.bottom > 0 && !document.hidden);
    };
    const start = async () => {
      begun = true;
      try {
        // a phone on its side has no room for the scene and the steps together
        const low = window.matchMedia("(max-height: 460px)").matches;
        const quality = low ? null : (await import("@/app/lib/quality")).pickQuality();
        if (cancelled) return;
        if (!quality) return setStatus("off");
        const { Building } = await import("@/app/building/Building");
        if (cancelled) return;
        const created = new Building({ canvas, quality, night: isNight(), words: lang === "ar" ? "left" : "right", picture, onLost: giveUp });
        building = created;
        await created.prepare();
        if (cancelled || building !== created) return;
        onScroll();
        setStatus("on");
      } catch (error) {
        console.info("3D is unavailable here, showing a still image instead.", error);
        giveUp();
      }
    };
    // Made ready two screens ahead, so nobody who stays at the top pays for it.
    const soon = new IntersectionObserver(([entry]) => entry.isIntersecting && !begun && void start(), { rootMargin: "200% 0px" });
    soon.observe(site);
    const sized = new ResizeObserver(() => {
      building?.resize();
      onScroll();
    });
    sized.observe(canvas);
    const onPointer = (e: PointerEvent) => building?.setPointer((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    const onRelease = (e: PointerEvent) => e.pointerType !== "mouse" && building?.setPointer(0, 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerup", onRelease, { passive: true });
    window.addEventListener("pointercancel", onRelease, { passive: true });
    document.addEventListener("visibilitychange", onScroll);
    const offDaylight = onDaylight(() => building?.setNight(isNight()));
    onScroll();
    return () => {
      cancelled = true;
      soon.disconnect();
      sized.disconnect();
      offDaylight();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      document.removeEventListener("visibilitychange", onScroll);
      building?.dispose();
    };
  }, [lang, picture]);

  return (
    <section ref={ref} id="studio" data-site={status} data-step="1" aria-labelledby="site-title" className="site-steps relative z-10">
      <div className={`${status === "off" ? "relative min-h-svh" : "sticky top-0 h-lvh"} site-still overflow-hidden`}>
        <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${status === "on" ? "opacity-100" : "opacity-0"}`} />
        <div className={`relative mx-auto flex ${status === "off" ? "min-h-svh" : "h-svh"} max-w-[1600px] flex-col justify-end px-3 pb-3 pt-[84px] md:px-10 md:pb-10 lg:flex-row lg:items-center lg:justify-end lg:pb-0`}>
          <div className="glass p-5 sm:p-7 lg:w-[36%] lg:min-w-[380px] lg:p-9">
            <h2 id="site-title" className="semi-wide text-[clamp(1.35rem,2.3vw,2.4rem)] leading-tight">
              {t.title}
            </h2>
            <ol className="mt-3 md:mt-6">
              {t.steps.map((step, i) => (
                <li key={step.title} className="border-t border-ink/20 py-2 md:py-3">
                  <h3 className="semi-wide flex gap-3 text-lg md:text-2xl">
                    <span className="w-5 text-deep">{i + 1}</span>
                    {step.title}
                  </h3>
                  <p className="ps-8 leading-snug text-ink/85 md:text-lg">
                    <span>{step.text}</span>
                  </p>
                </li>
              ))}
            </ol>
            {live && (
              <p className="mt-2 text-ink/80 max-lg:hidden">
                {t.now}{" "}
                <a href={live} target="_blank" rel="noopener noreferrer" dir="ltr" className="link inline-flex min-h-11 items-center break-all text-ink">
                  {hostOf(live)}
                </a>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
