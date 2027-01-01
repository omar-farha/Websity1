"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Coins from "@/app/components/site/Coins";
import Devices from "@/app/components/site/Devices";
import Versus from "@/app/components/site/Versus";
import { to, type Lang } from "@/app/lib/lang";
import { lookOf } from "@/app/lib/looks";
import type { WorkItem } from "@/app/lib/portfolio";
import { walkInSteps } from "./steps";

const T = {
  en: {
    label: "Our work, dealt like a deck of cards",
    you: "You",
    versus: "versus",
    crowd: "the crowd",
    title: "It’s a crowded market. We make you stand out.",
    text: "We design and build websites, online stores, booking systems and dashboards.",
    start: "Start a project",
    all: "All projects",
    open: "Open the site",
    tab: "(opens in a new tab)",
    project: "See the project",
    before: "Previous project",
    after: "Next project",
    skip: "Skip",
    peek: "Open it",
    drop: "Click me",
  },
  ar: {
    label: "شغلنا زي ورق الكوتشينة",
    you: "إنت",
    versus: "ضد",
    crowd: "الزحمة",
    title: "السوق زحمة. إحنا هنميّزك.",
    text: "بنصمم ونبرمج مواقع ومتاجر أونلاين وسيستمات حجز وداشبورد.",
    start: "ابدأ مشروعك",
    all: "كل المشاريع",
    open: "ادخل الموقع",
    tab: "(بيفتح في صفحة جديدة)",
    project: "شوف المشروع",
    before: "المشروع اللي قبله",
    after: "المشروع اللي بعده",
    skip: "عدّي",
    peek: "افتحه",
    drop: "دوس هنا",
  },
};

/** Where card `i` lies while the page rests at `stop`. */
function lie(i: number, stop: number, count: number) {
  const away = i + 1 - stop;
  if (stop === 0) {
    // a hand of cards, held at the bottom of the screen
    const from = i - (count - 1) / 2;
    return `translate(calc(${from} * var(--fan)), calc(var(--hand) + ${Math.abs(from) * 2.6}svh)) rotate(${from * 6}deg) scale(var(--held))`;
  }
  if (away === 0) return `rotate(${i % 2 ? 1.6 : -1.6}deg)`;
  if (away < 0) return `translate(${i % 2 ? 125 : -125}vw, -24svh) rotate(${i % 2 ? 38 : -38}deg)`;
  return `translate(${(away - 1) * 2}vw, 105svh) rotate(${away * 5}deg)`;
}

/** The opening: our projects as a hand of cards. Every scroll, swipe or arrow
 * key throws one away and plays the next; after the last the page simply scrolls. */
export default function Deck({ lang, items }: { lang: Lang; items: WorkItem[] }) {
  const t = T[lang];
  const stageRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const steps = useRef<ReturnType<typeof walkInSteps> | null>(null);
  const [stop, setStop] = useState(0);
  const [still, setStill] = useState(false);
  const count = items.length;
  const item = stop ? items[stop - 1] : null;

  useEffect(() => {
    // a phone on its side has no room for a card and its words
    const calm = window.matchMedia("(prefers-reduced-motion: reduce), (max-height: 460px)");
    const update = () => setStill(calm.matches);
    update();
    calm.addEventListener("change", update);
    return () => calm.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const frame = frameRef.current;
    if (!stage || !frame || still) return;
    const walk = walkInSteps({
      measure: () => {
        const top = Math.round(stage.getBoundingClientRect().top + window.scrollY);
        const each = (stage.offsetHeight - frame.offsetHeight) / Math.max(1, count);
        return Array.from({ length: count + 1 }, (_, i) => top + Math.round(i * each));
      },
      onStop: setStop,
    });
    steps.current = walk;
    return () => {
      walk.end();
      steps.current = null;
      setStop(0);
    };
  }, [count, still]);

  return (
    <section
      ref={stageRef}
      id="top"
      aria-label={t.label}
      data-stage={still ? "off" : "on"}
      data-stop={stop}
      data-project={item?.slug}
      className="relative"
      style={{ height: still ? "auto" : `calc(${count * 100}svh + 100lvh)` }}
    >
      <div ref={frameRef} data-tilt data-say={stop ? undefined : t.drop} className={`sheet-teal overflow-hidden ${still ? "relative min-h-svh" : "sticky top-0 h-lvh"}`}>
        <div aria-hidden className="rays" />
        {/* each project brings its own colours */}
        {items.map((p, i) => (
          <div key={p.slug} aria-hidden data-on={stop === i + 1} className="sheet" style={{ background: lookOf(p.slug).wall, color: lookOf(p.slug).name, transform: stop > i ? "none" : "translateY(104%) rotate(3deg)" }}>
            <p className="shout deck-name" style={{ "--letters": Math.max(6, p.name.length), "--word": Math.max(5, ...p.name.split(" ").map((w) => w.length)) } as React.CSSProperties}>
              <bdi>{p.name}</bdi>
            </p>
          </div>
        ))}

        <div className={still ? "relative min-h-svh" : "absolute inset-x-0 top-0 h-svh"}>
          {!still && <Coins count={[7, 15]} away={stop > 0} />}
          <div className={`relative z-20 mx-auto max-w-[1500px] px-4 pt-[clamp(104px,15svh,150px)] text-center transition duration-500 ${stop ? "invisible -translate-y-[60%] opacity-0" : ""}`}>
            <h1 className="versus-title shout">
              <span data-hit>{t.you}</span> <Versus label={t.versus} /> <span data-hit>{t.crowd}</span>
            </h1>
            <p className="wide mx-auto mt-4 text-[clamp(1.25rem,2.3vw,2.2rem)] md:mt-5">{t.title}</p>
            <p className="mx-auto mt-2 max-w-[46ch] text-base font-medium leading-snug md:max-w-none md:text-xl">{t.text}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href="#contact" className="btn btn-dark whitespace-nowrap max-sm:flex-1 max-sm:!px-2">
                {t.start}
              </Link>
              <Link href={to(lang, "/work")} className="btn btn-light whitespace-nowrap max-sm:flex-1 max-sm:!px-2">
                {t.all}
              </Link>
            </div>
          </div>

          <div className="deck" aria-hidden={!stop || undefined}>
            {items.map((p, i) => (
              <div key={p.slug} data-ledge className="deck-card" style={{ transform: lie(i, stop, count), zIndex: i + 1 }}>
                <div className="deal" style={{ animationDelay: `${i * 45}ms` }}>
                  <Link
                    href={to(lang, `/projects/${p.slug}`)}
                    prefetch={false}
                    tabIndex={stop === i + 1 ? 0 : -1}
                    aria-label={p.name}
                    data-say={stop ? t.peek : undefined}
                    className="block"
                  >
                    <Devices laptop={p.image} phone={stop > i ? p.mobileImage : null} eager sizes="(min-width: 768px) 50vw, 290px" />
                  </Link>
                  <span className="sticker absolute -bottom-4 start-5 rotate-[-4deg] md:-bottom-5 md:start-8">{p.kind}</span>
                </div>
              </div>
            ))}
          </div>

          {item && (
            <div key={item.slug} aria-live="polite" className={`arrive absolute inset-x-0 bottom-0 z-20 px-4 pb-5 md:px-10`} style={{ color: lookOf(item.slug).text }}>
              <div className="mx-auto flex max-w-[1500px] flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-10">
                <div>
                  <h2 className="sr-only">{item.name}</h2>
                  <p className="max-w-[44ch] text-lg font-medium leading-snug md:text-xl" dir="auto">
                    {item.summary}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {item.live && (
                    <a href={item.live} target="_blank" rel="noopener noreferrer" className="btn btn-light max-sm:flex-1 max-sm:!px-2">
                      {t.open}
                      <span className="sr-only"> {t.tab}</span>
                    </a>
                  )}
                  <Link href={to(lang, `/projects/${item.slug}`)} className="btn btn-primary max-sm:flex-1 max-sm:!px-2">
                    {t.project}
                  </Link>
                  <span className="flex items-center max-sm:w-full max-sm:justify-between">
                    <Step label={t.before} back onClick={() => steps.current?.to(stop - 1)} />
                    <span className="min-w-14 text-center font-bold tabular-nums" dir="ltr">
                      {stop} / {count}
                    </span>
                    <Step label={t.after} onClick={() => (stop < count ? steps.current?.to(stop + 1) : document.getElementById("after-tour")?.scrollIntoView({ behavior: "smooth" }))} />
                    <Link href="#after-tour" className="inline-flex min-h-11 items-center px-3 font-semibold underline decoration-2 underline-offset-4">
                      {t.skip}
                    </Link>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Step({ label, back = false, onClick }: { label: string; back?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid h-11 w-11 place-items-center rounded-full border-2 border-current">
      <svg viewBox="0 0 16 16" className={`h-4 w-4 ${back ? "rotate-180 rtl:rotate-0" : "rtl:rotate-180"}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 3l5 5-5 5" />
      </svg>
    </button>
  );
}
