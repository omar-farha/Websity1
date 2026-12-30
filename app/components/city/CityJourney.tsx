"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { City, CityOptions } from "@/app/city/City";
import { walkInSteps } from "@/app/components/home/hallSteps";
import { isNight, onDaylight } from "@/app/lib/daylight";

type Status = "waiting" | "on" | "off";
type Range = { chapter: number; start: number; end: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const MAP = 4;

/** Where on the page each scene is centred, and how long it stays. */
function measure(root: HTMLElement): Range[] {
  const view = window.innerHeight;
  return [...root.querySelectorAll<HTMLElement>("[data-chapter]")].map((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const spare = el.offsetHeight - view;
    const chapter = Number(el.dataset.chapter);
    return spare > 0 ? { chapter, start: top, end: top + spare } : { chapter, start: top + spare / 2, end: top + spare / 2 };
  });
}

function chapterAt(ranges: Range[], y: number) {
  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i];
    if (y < r.start) {
      const before = ranges[i - 1];
      if (!before) return r.chapter;
      const t = clamp((y - before.end) / Math.max(1, r.start - before.end), 0, 1);
      return before.chapter + ease(t) * (r.chapter - before.chapter);
    }
    if (y <= r.end) return r.chapter;
  }
  return ranges.at(-1)?.chapter ?? 0;
}

type Props = Pick<CityOptions, "sheet" | "featured" | "floors" | "showcase"> & {
  projects: { name: string; href: string }[];
  children: React.ReactNode;
};

/** The whole homepage happens over one 3D city. The sections are ordinary
 * HTML; this moves the camera to the place each one talks about.
 * Links marked data-enter="n" light up building n and fly into it. */
export default function CityJourney({ projects, sheet, featured, floors, showcase, children }: Props) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const spotsRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("waiting");
  const [options] = useState({ sheet, featured, floors, showcase });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const spots = spotsRef.current;
    if (!root || !canvas || !spots) return;
    let cancelled = false;
    let city: City | null = null;
    let ranges = measure(root);
    let chapter = 0;
    const touch = window.matchMedia("(hover: none)").matches;
    const links = [...spots.children] as HTMLElement[];
    const panels = [...root.querySelectorAll<HTMLElement>("[data-panel]")].map((el) => ({
      el,
      chapter: Number(el.closest<HTMLElement>("[data-chapter]")?.dataset.chapter),
    }));

    const onScroll = () => {
      chapter = chapterAt(ranges, window.scrollY);
      city?.setChapter(chapter);
      // Without a mouse, arriving at a building lights it up.
      if (touch) for (let i = 0; i < 3; i++) city?.setHover(i, Math.abs(chapter - (i + 1)) < 0.25);
      spots.dataset.names = String(Math.abs(chapter - MAP) < 0.2);
      for (const panel of panels) {
        const shown = city ? clamp(1.5 - Math.abs(chapter - panel.chapter) * 2.8, 0, 1) : 1;
        panel.el.style.opacity = String(shown);
        panel.el.style.visibility = shown === 0 ? "hidden" : "visible";
      }
    };
    const onMeasure = () => {
      ranges = measure(root);
      city?.resize();
      onScroll();
    };
    const onPointer = (e: PointerEvent) =>
      city?.setPointer((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    // A finger leans the view like a mouse does, and lets go when lifted.
    const onRelease = (e: PointerEvent) => e.pointerType !== "mouse" && city?.setPointer(0, 0);
    // So does tilting the phone, where the browser shares that without asking.
    let rest: { x: number; y: number } | null = null;
    let tilt = { x: 0, y: 0 };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null || window.innerWidth > window.innerHeight) return;
      const now = { x: e.gamma, y: e.beta };
      rest ??= now;
      // sensor noise is ignored, or the city would never stop drawing
      if (Math.hypot(now.x - tilt.x, now.y - tilt.y) < 1.5) return;
      tilt = now;
      city?.setPointer(clamp((now.x - rest.x) / 14, -1, 1), clamp((now.y - rest.y) / 14, -1, 1));
      rest = { x: rest.x + (now.x - rest.x) * 0.04, y: rest.y + (now.y - rest.y) * 0.04 };
    };

    const target = (e: Event) => (e.target as Element).closest?.<HTMLAnchorElement>("[data-enter]") ?? null;
    const light = (e: Event, on: boolean) => {
      if (e instanceof PointerEvent && e.pointerType !== "mouse") return;
      const link = target(e);
      if (link) city?.setHover(Number(link.dataset.enter), on);
    };
    const onOver = (e: Event) => light(e, true);
    const onOut = (e: Event) => light(e, false);
    // Fly into the building, then open the page behind it.
    const onEnter = (e: MouseEvent) => {
      const link = target(e);
      if (!link || !city || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      if (curtainRef.current) curtainRef.current.style.opacity = "1";
      for (const panel of panels) panel.el.style.opacity = "0";
      spots.style.opacity = "0";
      const href = link.getAttribute("href") ?? "/work";
      city.enter(Number(link.dataset.enter), () => router.push(href));
    };

    const onHidden = () => city?.setVisible(!document.hidden);

    const start = async () => {
      try {
        const quality = (await import("@/app/experience/quality")).pickQuality();
        if (cancelled) return;
        if (!quality) return setStatus("off");
        const { City } = await import("@/app/city/City");
        if (cancelled) return;
        const created = new City({
          ...options,
          canvas,
          quality,
          night: isNight(),
          onFrame: (rects) =>
            links.forEach((link, i) => {
              const r = rects[i];
              const here = chapter < 0.3 || Math.abs(chapter - MAP) < 0.3 || Math.abs(chapter - (i + 1)) < 0.2;
              const active = here && r && r.width > 0;
              link.style.display = active ? "block" : "none";
              if (!active) return;
              link.style.transform = `translate(${r.left}px, ${r.top}px)`;
              link.style.width = `${r.width}px`;
              link.style.height = `${r.height}px`;
            }),
          onLost: () => {
            city?.dispose();
            city = null;
            setStatus("off");
            onScroll();
          },
        });
        city = created;
        await created.prepare();
        if (cancelled || city !== created) return;
        onHidden();
        window.addEventListener("pointermove", onPointer, { passive: true });
        window.addEventListener("pointerup", onRelease, { passive: true });
        window.addEventListener("pointercancel", onRelease, { passive: true });
        if (touch) window.addEventListener("deviceorientation", onTilt);
        onMeasure();
        setStatus("on");
      } catch (error) {
        console.info("3D is unavailable here, showing still images instead.", error);
        city?.dispose();
        city = null;
        if (!cancelled) setStatus("off");
      }
    };

    // The page is complete without 3D, so it waits for the browser to be free.
    let idle = 0;
    const whenReady = () => {
      idle = window.requestIdleCallback
        ? window.requestIdleCallback(() => void start(), { timeout: 1200 })
        : window.setTimeout(() => void start(), 200);
    };
    if (document.readyState === "complete") whenReady();
    else window.addEventListener("load", whenReady, { once: true });

    onScroll();
    const resizeObserver = new ResizeObserver(onMeasure);
    resizeObserver.observe(canvas);
    resizeObserver.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onHidden);
    const offDaylight = onDaylight(() => city?.setNight(isNight()));
    root.addEventListener("pointerover", onOver);
    root.addEventListener("pointerout", onOut);
    root.addEventListener("focusin", onOver);
    root.addEventListener("focusout", onOut);
    root.addEventListener("click", onEnter, { capture: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", whenReady);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      resizeObserver.disconnect();
      offDaylight();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      window.removeEventListener("deviceorientation", onTilt);
      document.removeEventListener("visibilitychange", onHidden);
      root.removeEventListener("pointerover", onOver);
      root.removeEventListener("pointerout", onOut);
      root.removeEventListener("focusin", onOver);
      root.removeEventListener("focusout", onOut);
      root.removeEventListener("click", onEnter, { capture: true });
      city?.dispose();
    };
  }, [options, router]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return walkInSteps({ clear: 0 });
  }, []);

  return (
    <div ref={rootRef} data-journey={status} className="city">
      <div className="city-still fixed inset-x-0 top-0 h-lvh" aria-hidden>
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${status === "on" ? "opacity-100" : "opacity-0"}`}
        />
      </div>

      {/* The buildings themselves can be clicked. Keyboard and screen-reader
          users have the same links in the sections. */}
      <div ref={spotsRef} aria-hidden className="group fixed inset-x-0 top-0 h-lvh overflow-hidden transition-opacity" data-names="false">
        {projects.map((project, i) => (
          <a key={project.href} href={project.href} data-enter={i} tabIndex={-1} className="group/spot absolute left-0 top-0 hidden">
            <span className="absolute left-1/2 top-full mt-1 max-w-[170%] -translate-x-1/2 truncate rounded-full bg-paper/90 px-2.5 py-0.5 text-[11px] font-semibold text-ink opacity-0 shadow-sm transition-opacity duration-300 group-hover/spot:opacity-100 group-data-[names=true]:opacity-100 md:px-3 md:py-1 md:text-sm">
              {project.name}
            </span>
          </a>
        ))}
      </div>

      <div
        ref={curtainRef}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[60] bg-paper opacity-0 transition-opacity delay-500 duration-300"
      />
      <div className="pointer-events-none relative">{children}</div>
    </div>
  );
}
