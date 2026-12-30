"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ExperienceOptions } from "@/app/experience/Experience";
import type { WorkItem } from "@/app/lib/portfolio";
import { walkInSteps } from "./hallSteps";
import ScenePoster from "./ScenePoster";

/** What the page asks of a 3D scene; the halls and the city all answer it. */
type Experience = {
  prepare(): Promise<void>;
  resize(): void;
  dispose(): void;
  setChapter(value: number): void;
  setPointer(x: number, y: number): void;
  setHover(index: number, on: boolean): void;
  setVisible(visible: boolean): void;
  enter(index: number, done: () => void): void;
};
type SceneName = "hall" | "hall-black" | "city";

type SceneOptions = Omit<ExperienceOptions, "quality">;

/** Builds the scene, or returns null on a device that should not run it. */
async function loadScene(scene: SceneName): Promise<((options: SceneOptions) => Experience) | null> {
  if (scene === "hall-black") {
    // Its own quality levels: the black hall glows on strong graphics cards.
    const quality = (await import("@/app/experience-black/quality")).pickQuality();
    if (!quality) return null;
    const { Experience: Hall } = await import("@/app/experience-black/Experience");
    return (options) => new Hall({ ...options, quality });
  }
  const quality = (await import("@/app/experience/quality")).pickQuality();
  if (!quality) return null;
  if (scene === "city") {
    const { City } = await import("@/app/city/City");
    return (options) => new City({ ...options, quality });
  }
  const { Experience: Hall } = await import("@/app/experience/Experience");
  return (options) => new Hall({ ...options, quality });
}

type Status = "waiting" | "on" | "off";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const ease = (t: number) => t * t * (3 - 2 * t);

type Range = { chapter: number; start: number; end: number };

/** Where each chapter of the walk sits on the page. Taller chapters hold the
 * camera still while they stay pinned. */
function measureChapters(): Range[] {
  const view = window.innerHeight;
  const ranges: Range[] = [];
  document.querySelectorAll<HTMLElement>("[data-chapter]").forEach((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const chapter = Number(el.dataset.chapter);
    if (chapter === 6) ranges.push({ chapter: 5, start: top - view, end: top - view });
    ranges.push({ chapter, start: top, end: top + Math.max(0, el.offsetHeight - view) });
  });
  return ranges.sort((a, b) => a.start - b.start);
}

function chapterAt(ranges: Range[], y: number) {
  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i];
    if (y < r.start) {
      const before = ranges[i - 1];
      if (!before) return r.chapter;
      const t = (y - before.end) / Math.max(1, r.start - before.end);
      return before.chapter + ease(clamp(t, 0, 1)) * (r.chapter - before.chapter);
    }
    if (y <= r.end) return r.chapter;
  }
  return ranges.at(-1)?.chapter ?? 0;
}

/** The hero and the three doorways, with the 3D hall fixed behind the page.
 * All text and links are ordinary HTML; the canvas only adds to them. */
export default function Journey({
  projects,
  scene = "hall",
  children,
}: {
  projects: WorkItem[];
  scene?: SceneName;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const experienceRef = useRef<Experience | null>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const doorRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [status, setStatus] = useState<Status>("waiting");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let experience: Experience | null = null;
    let ranges = measureChapters();
    let chapter = 0;

    const touch = window.matchMedia("(hover: none)").matches;

    const onScroll = () => {
      chapter = chapterAt(ranges, window.scrollY);
      experience?.setChapter(chapter);
      // Without a mouse, arriving at a doorway lights it up.
      if (touch) projects.forEach((_, i) => experience?.setHover(i, Math.abs(chapter - (i + 1)) < 0.25));
      textRefs.current.forEach((el, i) => {
        if (!el) return;
        const shown = experience ? clamp(1.35 - Math.abs(chapter - (i + 1)) * 3.2, 0, 1) : 1;
        el.style.opacity = String(shown);
        el.style.visibility = shown === 0 ? "hidden" : "visible";
      });
    };
    const onMeasure = () => {
      ranges = measureChapters();
      experience?.resize();
      onScroll();
    };
    const onPointer = (e: PointerEvent) =>
      experience?.setPointer((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    // A finger moves the view like a mouse does, and lets go of it when lifted.
    const onRelease = (e: PointerEvent) => e.pointerType !== "mouse" && experience?.setPointer(0, 0);
    // So does tilting the phone, where the browser shares that without asking.
    // Small sensor noise is ignored, or the hall would never stop drawing.
    let rest: { x: number; y: number } | null = null;
    let tilt = { x: 0, y: 0 };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null || window.innerWidth > window.innerHeight) return;
      const now = { x: e.gamma, y: e.beta };
      rest ??= now;
      if (Math.hypot(now.x - tilt.x, now.y - tilt.y) < 1.5) return;
      tilt = now;
      experience?.setPointer(clamp((now.x - rest.x) / 14, -1, 1), clamp((now.y - rest.y) / 14, -1, 1));
      // However the phone is held becomes the new middle after a while.
      rest = { x: rest.x + (now.x - rest.x) * 0.04, y: rest.y + (now.y - rest.y) * 0.04 };
    };

    // Stop drawing whenever a solid section covers the hall.
    const stages = new Set<Element>();
    const stageObserver = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? stages.add(e.target) : stages.delete(e.target)));
      experience?.setVisible(stages.size > 0 && !document.hidden);
    });
    document.querySelectorAll("[data-stage]").forEach((el) => stageObserver.observe(el));
    const onHidden = () => experience?.setVisible(stages.size > 0 && !document.hidden);

    const start = async () => {
      try {
        const create = await loadScene(scene);
        if (cancelled) return;
        if (!create) return setStatus("off");
        const created = create({
          canvas,
          screens: projects.map((p) => ({
            wide: p.image,
            tall: p.mobileImage ?? p.image,
          })),
          onFrame: (rects) =>
            rects.forEach((r, i) => {
              const door = doorRefs.current[i];
              if (!door) return;
              const active = Math.abs(chapter - (i + 1)) < 0.2 && r.width > 0;
              door.style.display = active ? "block" : "none";
              if (active) {
                door.style.transform = `translate(${r.left}px, ${r.top}px)`;
                door.style.width = `${r.width}px`;
                door.style.height = `${r.height}px`;
              }
            }),
          onLost: () => {
            experience?.dispose();
            experience = experienceRef.current = null;
            setStatus("off");
            onScroll();
          },
        });
        experience = experienceRef.current = created;
        await created.prepare();
        // The graphics driver can reset while the hall loads; onLost has then
        // already switched to the still images.
        if (cancelled || experience !== created) return;
        created.setVisible(stages.size > 0 && !document.hidden);
        window.addEventListener("pointermove", onPointer, { passive: true });
        window.addEventListener("pointerup", onRelease, { passive: true });
        window.addEventListener("pointercancel", onRelease, { passive: true });
        if (touch) window.addEventListener("deviceorientation", onTilt);
        onMeasure();
        setStatus("on");
      } catch (error) {
        console.info("3D is unavailable here, showing still images instead.", error);
        experience?.dispose();
        experience = experienceRef.current = null;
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

    return () => {
      cancelled = true;
      window.removeEventListener("load", whenReady);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      resizeObserver.disconnect();
      stageObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      window.removeEventListener("deviceorientation", onTilt);
      document.removeEventListener("visibilitychange", onHidden);
      experience?.dispose();
      experienceRef.current = null;
    };
  }, [projects, scene]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return walkInSteps();
  }, [projects]);

  const hover = (i: number, on: boolean) => experienceRef.current?.setHover(i, on);

  // Walk through the doorway, then open the page behind it.
  const enter = (e: React.MouseEvent, i: number, href: string) => {
    const experience = experienceRef.current;
    if (!experience || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (curtainRef.current) curtainRef.current.style.opacity = "1";
    textRefs.current.forEach((el) => el && (el.style.opacity = "0"));
    experience.enter(i, () => router.push(href));
  };

  return (
    <div data-journey={status}>
      <div className="fixed inset-x-0 top-0 h-lvh" aria-hidden>
        <ScenePoster name={({ hall: "hero", "hall-black": "black-hero", city: "city" } as const)[scene]} priority />
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${
            status === "on" ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
      <div
        ref={curtainRef}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[60] bg-paper opacity-0 transition-opacity delay-500 duration-300"
      />

      {children}

      <section id="featured" data-stage data-anchor aria-label="Featured projects" className="relative !scroll-mt-0">
        {projects.map((project, i) => {
          const href = `/projects/${project.slug}`;
          const right = i % 2 === 0;
          return (
            <article key={project.slug} data-chapter={i + 1} className="relative h-svh">
              <div className="sticky top-0 h-svh overflow-hidden">
                {status === "on" && (
                  <Link
                    ref={(el) => {
                      doorRefs.current[i] = el;
                    }}
                    href={href}
                    aria-hidden
                    tabIndex={-1}
                    onPointerEnter={(e) => e.pointerType === "mouse" && hover(i, true)}
                    onPointerLeave={(e) => e.pointerType === "mouse" && hover(i, false)}
                    onClick={(e) => enter(e, i, href)}
                    className="absolute left-0 top-0 hidden"
                  />
                )}

                <div
                  className={`pointer-events-none mx-auto flex h-full max-w-[1600px] flex-col justify-end px-5 pb-10 md:px-10 lg:flex-row lg:items-center lg:gap-14 lg:pb-0 ${
                    right ? "lg:justify-end" : "lg:justify-start"
                  }`}
                >
                  {status === "off" && (
                    <Link
                      href={href}
                      aria-hidden
                      tabIndex={-1}
                      className={`doorway cut cut-lg pointer-events-auto mb-8 block min-h-0 w-full lg:mb-0 lg:w-[56%] lg:shrink-0 ${
                        right ? "" : "lg:order-2"
                      }`}
                    >
                      <span className="relative block aspect-[4/3] max-h-[44svh] w-full overflow-hidden md:aspect-[2.1] lg:max-h-none">
                        <Image src={project.image} alt="" fill sizes="(min-width: 1024px) 56vw, 100vw" className="object-cover object-top" />
                      </span>
                    </Link>
                  )}

                  <div
                    ref={(el) => {
                      textRefs.current[i] = el;
                    }}
                    className="relative lg:w-[31%] lg:min-w-[340px]"
                  >
                    {/* keeps the words readable over whatever is behind them */}
                    <div
                      aria-hidden
                      className="absolute -inset-x-[45%] -bottom-24 -top-24 -z-10 bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-paper)_86%,transparent),color-mix(in_srgb,var(--color-paper)_60%,transparent)_55%,transparent)]"
                    />
                    <p className="text-ink/75">{project.kind}</p>
                    <h2 className="wide mt-2 text-[clamp(2.25rem,4.3vw,4.75rem)]">{project.name}</h2>
                    <p className="mt-4 max-w-[38ch] text-lg leading-snug text-ink/80">{project.summary}</p>
                    <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                      <Link
                        href={href}
                        onPointerEnter={(e) => e.pointerType === "mouse" && hover(i, true)}
                        onPointerLeave={(e) => e.pointerType === "mouse" && hover(i, false)}
                        onFocus={() => hover(i, true)}
                        onBlur={() => hover(i, false)}
                        onClick={(e) => enter(e, i, href)}
                        className="btn btn-primary cut"
                      >
                        Explore project
                        <span className="sr-only">: {project.name}</span>
                      </Link>
                      {project.live && (
                        <a
                          href={project.live}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link inline-flex min-h-11 items-center"
                        >
                          Visit live site
                          <span className="sr-only"> of {project.name} (opens in a new tab)</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
