"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ProjectCard from "@/app/components/work/ProjectCard";
import { to, type Lang } from "@/app/lib/lang";
import type { WorkItem } from "@/app/lib/portfolio";
import { SECTIONS, type Section } from "@/app/lib/sections";

const T = {
  en: {
    title: "More we’ve made",
    all: (n: number) => `All ${n} projects`,
    every: "All",
    filter: "Choose a kind of project",
    names: { Restaurants: "Restaurants", Brands: "Brands", Systems: "Systems", Portfolios: "Portfolios" },
    before: "Previous projects",
    after: "Next projects",
    next: "Yours could be next",
    start: "Start a project",
  },
  ar: {
    title: "وكمان عملنا دول",
    all: (n: number) => `كل المشاريع (${n})`,
    every: "الكل",
    filter: "اختار نوع المشاريع",
    names: { Restaurants: "مطاعم", Brands: "براندات", Systems: "سيستمز", Portfolios: "بورتفوليوز" },
    before: "المشاريع اللي قبلها",
    after: "المشاريع اللي بعدها",
    next: "مكانك هنا",
    start: "ابدأ مشروعك",
  },
};

/** All our projects, four at a time, sorted onto shelves and flipped through sideways. */
export default function Shelves({ lang, items }: { lang: Lang; items: WorkItem[] }) {
  const t = T[lang];
  const rail = useRef<HTMLUListElement>(null);
  const [shelf, setShelf] = useState<Section | null>(null);
  const [reach, setReach] = useState(1); // screens of cards whose pictures may load
  const [ends, setEnds] = useState({ start: true, end: false });
  const shown = shelf ? items.filter((item) => item.section === shelf) : items;
  const few = shown.length < 4;

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const look = () => {
      const at = Math.abs(el.scrollLeft); // negative when reading right to left
      setEnds({ start: at < 8, end: at > el.scrollWidth - el.clientWidth - 8 });
      if (at > 8) setReach((was) => Math.max(was, Math.ceil(at / el.clientWidth) + 1));
    };
    el.scrollLeft = 0;
    look();
    el.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    return () => {
      el.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
    };
  }, [shelf]);

  const flip = (by: number) => {
    const el = rail.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: by * el.clientWidth * (lang === "ar" ? -1 : 1), behavior: calm ? "auto" : "smooth" });
  };

  return (
    <section id="featured" data-anchor aria-labelledby="work-title" className="overflow-hidden bg-paper py-16 md:py-24">
      <div className="mx-auto max-w-[1580px] px-4 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <h2 id="work-title" className="shout text-[clamp(2.3rem,6vw,6rem)]">{t.title}</h2>
          <Link href={to(lang, "/work")} className="btn btn-dark">{t.all(items.length)}</Link>
        </div>
        <div className="mt-8 flex items-center justify-between gap-6 md:mt-10">
          <div role="group" aria-label={t.filter} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
            {[null, ...SECTIONS.filter((name) => items.some((item) => item.section === name))].map((name) => (
              <button
                key={name ?? "all"}
                type="button"
                aria-pressed={shelf === name}
                onClick={() => setShelf(name)}
                className={`inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 border-[var(--edge)] px-5 font-bold transition-colors ${
                  shelf === name ? "bg-teal text-on-teal" : "bg-card text-ink hover:bg-mist"
                }`}
              >
                {name ? t.names[name] : t.every}
                <span className="tabular-nums opacity-70">{name ? items.filter((item) => item.section === name).length : items.length}</span>
              </button>
            ))}
          </div>
          <div className={`hidden shrink-0 gap-2 md:flex ${ends.start && ends.end ? "md:invisible" : ""}`}>
            <Flip label={t.before} back off={ends.start} onClick={() => flip(-1)} />
            <Flip label={t.after} off={ends.end} onClick={() => flip(1)} />
          </div>
        </div>
        <ul ref={rail} key={shelf ?? "all"} data-few={few} className="shelf no-scrollbar -mx-4 mt-4 px-4 pb-4 pt-4 md:-mx-10 md:px-10">
          {shown.map((item, i) => (
            <li key={item.slug} className="snap-start">
              {/* four to a screen, and one screen ahead */}
              <ProjectCard lang={lang} item={item} index={items.indexOf(item)} bare={i >= (reach + 1) * 4} sizes="(min-width: 1024px) 300px, 44vw" />
            </li>
          ))}
          <li className="snap-start">
            <Link href="#contact" className="flex h-full min-h-44 flex-col items-center justify-center gap-4 rounded-[clamp(16px,1.8vw,28px)] border-[3px] border-dashed border-teal p-4 text-center transition-colors hover:bg-teal hover:text-on-teal">
              <span className="shout text-[clamp(1.5rem,2.3vw,2.4rem)]">{t.next}</span>
              <span className="link font-semibold">{t.start}</span>
            </Link>
          </li>
        </ul>
        <div className={`mt-3 flex justify-center gap-3 md:hidden ${ends.start && ends.end ? "hidden" : ""}`}>
          <Flip label={t.before} back off={ends.start} onClick={() => flip(-1)} />
          <Flip label={t.after} off={ends.end} onClick={() => flip(1)} />
        </div>
      </div>
    </section>
  );
}

function Flip({ label, back = false, off, onClick }: { label: string; back?: boolean; off: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={off}
      onClick={onClick}
      className="grid h-12 w-12 place-items-center rounded-full border-2 border-[var(--edge)] bg-teal text-on-teal transition-opacity disabled:opacity-35"
    >
      <svg viewBox="0 0 16 16" className={`h-5 w-5 ${back ? "rotate-180 rtl:rotate-0" : "rtl:rotate-180"}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M6 3l5 5-5 5" />
      </svg>
    </button>
  );
}
