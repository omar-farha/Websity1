"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { City, CityOptions } from "@/app/city/City";
import { isNight, onDaylight } from "@/app/lib/daylight";
import { to, type Lang } from "@/app/lib/lang";
import type { WorkItem } from "@/app/lib/portfolio";
import { walkInSteps } from "./steps";

const T = {
  en: {
    stage: "Our work, as a city",
    open: "Open the site",
    tab: "(opens in a new tab)",
    project: "See the project",
    before: "Back",
    after: "Next project",
    skip: "Skip the tour",
  },
  ar: {
    stage: "شغلنا على شكل مدينة",
    open: "ادخل الموقع",
    tab: "(بيفتح في صفحة جديدة)",
    project: "شوف المشروع",
    before: "ارجع",
    after: "المشروع الجاي",
    skip: "عدّي الجولة",
  },
};
const NAVBAR = 72;

type Props = {
  lang: Lang;
  /** Every project, those the tour stops at first. */
  items: WorkItem[];
  stops: number;
  sheet: Omit<CityOptions["sheet"], "place">;
  place: number[];
  /** The opening words, shown over the whole city. */
  children: React.ReactNode;
};

/** The opening: the whole city with the pyramids behind it, then one project
 * for every scroll, swipe or arrow key. After that the page scrolls as usual. */
export default function CityStage({ lang, items, stops, sheet, place, children }: Props) {
  const t = T[lang];
  const stageRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const world = useRef<City | null>(null);
  const steps = useRef<ReturnType<typeof walkInSteps> | null>(null);
  const stopRef = useRef(0);
  const [stop, setStop] = useState(0); // 0 is the whole city
  const [status, setStatus] = useState<"waiting" | "on" | "off">("waiting");
  const [data] = useState({ lang, items, stops, sheet, place });

  useEffect(() => {
    const stage = stageRef.current;
    const frame = frameRef.current;
    if (!stage || !frame || status === "off") return;
    const { stops } = data;
    const walk = walkInSteps({
      measure: () => {
        const top = Math.round(stage.getBoundingClientRect().top + window.scrollY);
        const each = (stage.offsetHeight - frame.offsetHeight) / stops;
        return [...Array.from({ length: stops + 1 }, (_, i) => top + Math.round(i * each)), top + stage.offsetHeight - NAVBAR];
      },
      onStop: (index) => {
        const next = Math.min(index, stops);
        stopRef.current = next;
        setStop(next);
        world.current?.go(next);
        world.current?.sharpen(next + 1);
      },
    });
    steps.current = walk;
    return () => {
      walk.end();
      steps.current = null;
    };
  }, [data, status]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    let cancelled = false;
    const giveUp = () => {
      world.current?.dispose();
      world.current = null;
      if (!cancelled) setStatus("off");
    };
    // A phone on its side has no room for the scene and the words together.
    const low = window.matchMedia("(max-height: 460px)");
    const start = async () => {
      try {
        const quality = low.matches ? null : (await import("@/app/lib/quality")).pickQuality();
        if (cancelled) return;
        if (!quality) return setStatus("off");
        const { City } = await import("@/app/city/City");
        if (cancelled) return;
        const created = new City({
          canvas,
          quality,
          night: isNight(),
          sheet: { ...data.sheet, place: data.place },
          stops: data.items.slice(0, data.stops).map((item) => item.image),
          words: data.lang === "ar" ? "right" : "left",
          onFrame: (rects) => {
            const links = linksRef.current?.children;
            if (!links) return;
            const at = stopRef.current;
            rects.forEach((r, i) => {
              const link = links[i] as HTMLElement | undefined;
              if (!link) return;
              const active = r.width > 0 && (at === 0 || at === i + 1);
              link.style.visibility = active ? "visible" : "hidden";
              if (!active) return;
              link.style.transform = `translate(${r.left}px, ${r.top}px)`;
              link.style.width = `${r.width}px`;
              link.style.height = `${r.height}px`;
            });
          },
          onLost: giveUp,
        });
        world.current = created;
        created.setVisible(near && !document.hidden);
        await created.prepare();
        created.go(stopRef.current);
        if (!cancelled && world.current === created) setStatus("on");
      } catch (error) {
        console.info("3D is unavailable here, showing the list of projects instead.", error);
        giveUp();
      }
    };
    let idle = 0;
    const whenReady = () => {
      idle = window.requestIdleCallback ? window.requestIdleCallback(() => void start(), { timeout: 1200 }) : window.setTimeout(() => void start(), 200);
    };
    if (document.readyState === "complete") whenReady();
    else window.addEventListener("load", whenReady, { once: true });

    let near = true;
    const watch = () => world.current?.setVisible(near && !document.hidden);
    const seen = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      watch();
    });
    seen.observe(stage);
    const sized = new ResizeObserver(() => (low.matches ? giveUp() : world.current?.resize()));
    sized.observe(canvas);
    const onPointer = (e: PointerEvent) => near && world.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    const onRelease = (e: PointerEvent) => e.pointerType !== "mouse" && world.current?.setPointer(0, 0);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerup", onRelease, { passive: true });
    window.addEventListener("pointercancel", onRelease, { passive: true });
    document.addEventListener("visibilitychange", watch);
    const offDaylight = onDaylight(() => world.current?.setNight(isNight()));
    return () => {
      cancelled = true;
      window.removeEventListener("load", whenReady);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      seen.disconnect();
      sized.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      document.removeEventListener("visibilitychange", watch);
      offDaylight();
      world.current?.dispose();
      world.current = null;
    };
  }, [data]);

  const item = stop ? items[stop - 1] : null;

  return (
    <>
      <section
        ref={stageRef}
        id="top"
        data-stage={status}
        data-stop={stop}
        data-project={item?.slug}
        aria-label={t.stage}
        className="relative"
        style={{ height: status === "off" ? "auto" : `calc(${stops * 100}svh + 100lvh)` }}
      >
        <div ref={frameRef} className={`city-still overflow-hidden ${status === "off" ? "relative min-h-svh" : "sticky top-0 h-lvh"}`}>
          <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${status === "on" ? "opacity-100" : "opacity-0"}`} />

          <div className={status === "off" ? "" : "pointer-events-none absolute inset-x-0 top-0 z-10 h-svh [&_a]:pointer-events-auto [&_button]:pointer-events-auto"}>
            <div className={`pointer-events-none relative z-10 transition-opacity duration-300 ${status === "off" ? "" : "h-full"} ${item ? "pointer-events-none invisible opacity-0" : ""}`}>{children}</div>

            {item && (
              <div
                aria-live="polite"
                className="absolute inset-x-3 bottom-3 z-10 rounded-[20px] bg-paper p-4 shadow-[0_24px_60px_-18px_rgb(4_35_40/0.7)] outline-none sm:p-6 md:end-auto md:bottom-auto md:start-10 md:top-[calc(50%+36px)] md:w-[min(34vw,460px)] md:-translate-y-1/2 md:p-7"
              >
                <p className="text-ink/75" dir="auto">{item.kind}</p>
                <h2 className="wide mt-1 text-[1.75rem] md:mt-2 md:text-[clamp(2rem,3vw,3.1rem)]">
                  <bdi>{item.name}</bdi>
                </h2>
                <p className="mt-2 leading-snug text-ink/85 md:text-lg" dir="auto">
                  {item.summary}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 md:mt-5">
                  {item.live && (
                    <a href={item.live} target="_blank" rel="noopener noreferrer" className="btn btn-primary !min-h-12">
                      {t.open}
                      <span className="sr-only"> {t.tab}</span>
                    </a>
                  )}
                  <Link href={to(lang, `/projects/${item.slug}`)} className={item.live ? "link inline-flex min-h-12 items-center" : "btn btn-primary !min-h-12"}>
                    {t.project}
                  </Link>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-line pt-1 md:mt-5 md:pt-3">
                  <button type="button" onClick={() => steps.current?.to(stop - 1)} className="inline-flex min-h-11 items-center gap-2 pe-2 font-semibold">
                    <Arrow back />
                    {t.before}
                  </button>
                  <span className="tabular-nums text-smoke" dir="ltr">
                    {stop} / {stops}
                  </span>
                  <button type="button" onClick={() => steps.current?.to(stop + 1)} className="inline-flex min-h-11 items-center gap-2 ps-2 font-semibold">
                    {t.after}
                    <Arrow />
                  </button>
                </div>
              </div>
            )}

            {item && (
              <Link href="#after-tour" className="absolute end-3 top-[84px] z-10 inline-flex min-h-11 items-center rounded-full bg-paper px-5 font-semibold shadow-md hover:text-deep md:bottom-8 md:end-10 md:top-auto">
                {t.skip}
              </Link>
            )}
          </div>

          {/* The camera lays these over the buildings, so each one opens. */}
          {status !== "off" && (
            <div ref={linksRef} aria-hidden className={status === "on" ? "" : "hidden"}>
              {items.map((p) => (
                <Link key={p.slug} href={to(lang, `/projects/${p.slug}`)} prefetch={false} tabIndex={-1} title={p.name} style={{ visibility: "hidden" }} className="absolute left-0 top-0" />
              ))}
            </div>
          )}
        </div>
      </section>

      {status === "off" && (
        <section aria-label={t.stage} className="bg-paper px-5 py-14 md:px-10">
          <ul className="mx-auto grid max-w-[1520px] gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {items.slice(0, stops).map((s) => (
              <li key={s.slug}>
                <Link href={to(lang, `/projects/${s.slug}`)} className="group block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image} alt="" loading="lazy" className="aspect-[2.1] w-full rounded-[16px] object-cover object-top" />
                  <span className="semi-wide mt-4 block text-2xl group-hover:text-deep">
                    <bdi>{s.name}</bdi>
                  </span>
                  <span className="mt-1 block text-ink/80" dir="auto">
                    {s.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-4 w-4 ${back ? "rotate-180 rtl:rotate-0" : "rtl:rotate-180"}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 3l5 5-5 5" />
    </svg>
  );
}
