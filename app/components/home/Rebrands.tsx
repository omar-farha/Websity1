"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Cover from "@/app/components/site/Cover";
import Devices from "@/app/components/site/Devices";
import { to, type Lang } from "@/app/lib/lang";

export type Rebrand = { slug: string; name: string; before: string; after: string; phone: string | null };

const T = {
  en: {
    title: "Same brand. New face.",
    text: "Some clients came to us with a website already. Drag the line to see what it was, and what it is now.",
    before: "Before",
    after: "After",
    slide: (name: string) => `How much of the old ${name} website to show`,
    pick: "Choose a brand",
    open: "See the project",
    sample: "Only you see this here. The live site shows it once you add a Before picture in the dashboard.",
  },
  ar: {
    title: "نفس البراند. بوش جديد.",
    text: "فيه عملاء جولنا وعندهم موقع أصلًا. حرّك الخط وشوف كان إزاي وبقى إزاي.",
    before: "قبل",
    after: "بعد",
    slide: (name: string) => `قد إيه يبان من موقع ${name} القديم`,
    pick: "اختار براند",
    open: "شوف المشروع",
    sample: "الجزء ده ظاهر ليك هنا بس. هيظهر على الموقع لما تضيف صورة «قبل» من الداشبورد.",
  },
};

/** Websites we redid: one laptop, the old site on one side of the line and ours on the other. */
export default function Rebrands({ lang, items, sample }: { lang: Lang; items: Rebrand[]; sample: boolean }) {
  const t = T[lang];
  const [at, setAt] = useState(0);
  const [line, setLine] = useState(50);
  const stage = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const item = items[at];

  // on arrival the line sweeps once, to show that it moves
  useEffect(() => {
    const el = stage.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        const begin = performance.now();
        const sweep = (now: number) => {
          const p = Math.min(1, (now - begin) / 1700);
          if (held.current) return;
          setLine(50 + 38 * Math.sin(p * Math.PI * 2) * (1 - p * 0.4));
          if (p < 1) raf = requestAnimationFrame(sweep);
          else setLine(50);
        };
        raf = requestAnimationFrame(sweep);
      },
      { threshold: 0.6 }
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="rebrands" data-anchor aria-labelledby="rebrands-title" className="sheet-teal px-4 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-[1500px]">
        <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[1.5fr_1fr]">
          <h2 id="rebrands-title" className="shout text-[clamp(2.3rem,6vw,6rem)]">{t.title}</h2>
          <p className="max-w-[44ch] text-lg font-medium leading-snug md:text-xl">{t.text}</p>
        </div>
        {sample && <p className="mt-5 inline-block rounded-xl border-2 border-dashed border-[#07191e] px-4 py-2 font-medium">{t.sample}</p>}
        <div ref={stage} dir="ltr" className="split mx-auto mt-10 max-w-[980px] md:mt-14" style={{ "--line": `${line}%` } as React.CSSProperties}>
          <Devices key={item.slug} laptop={item.after} phone={item.phone} sizes="(min-width: 1024px) 900px, 88vw">
            <span className="split-old">
              <Cover src={item.before} sizes="(min-width: 1024px) 900px, 88vw" className="absolute inset-0 h-full w-full object-cover object-left-top" />
            </span>
            <span className="split-line">
              <i>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
                </svg>
              </i>
            </span>
            <span className="sticker split-word start-[3%]" data-off={line < 16}>{t.before}</span>
            <span className="sticker split-word end-[3%]" data-off={line > 84}>{t.after}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(line)}
              aria-label={t.slide(item.name)}
              onPointerDown={() => (held.current = true)}
              onChange={(e) => {
                held.current = true;
                setLine(Number(e.target.value));
              }}
            />
          </Devices>
        </div>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          {items.length > 1 && (
            <div role="group" aria-label={t.pick} className="flex flex-wrap justify-center gap-2">
              {items.map((it, i) => (
                <button
                  key={it.slug}
                  type="button"
                  aria-pressed={i === at}
                  onClick={() => setAt(i)}
                  className={`min-h-12 rounded-full border-2 border-[#07191e] px-5 font-bold ${i === at ? "bg-[#07191e] text-white" : "bg-white text-[#07191e]"}`}
                >
                  <bdi>{it.name}</bdi>
                </button>
              ))}
            </div>
          )}
          <Link href={to(lang, `/projects/${item.slug}`)} className="btn btn-dark">{t.open}</Link>
        </div>
      </div>
    </section>
  );
}
