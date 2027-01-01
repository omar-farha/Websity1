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
    shelves: {
      Brands: { name: "Brands", what: "Online stores with products, a cart, checkout and cash on delivery.", yours: "Your brand here" },
      Restaurants: { name: "Restaurants", what: "A menu with prices, the nearest branch, and ordering on every screen.", yours: "Your restaurant here" },
      Systems: { name: "Systems", what: "Booking, accounts and dashboards you run yourself, without calling a developer.", yours: "Your system here" },
      Portfolios: { name: "Portfolios", what: "Your work and your story, on a page people remember.", yours: "Your portfolio here" },
    },
    before: "Previous projects",
    after: "Next projects",
    start: "Start a project",
  },
  ar: {
    title: "وكمان عملنا دول",
    all: (n: number) => `كل المشاريع (${n})`,
    shelves: {
      Brands: { name: "براندات", what: "متجر أونلاين بمنتجات وسلة وطلب ودفع عند الاستلام.", yours: "البراند بتاعك هنا" },
      Restaurants: { name: "مطاعم", what: "منيو بالأسعار، وأقرب فرع، والطلب من أي شاشة.", yours: "مطعمك هنا" },
      Systems: { name: "سيستمز", what: "حجز وحسابات وداشبورد تديرها بنفسك، من غير ما تكلم مبرمج.", yours: "السيستم بتاعك هنا" },
      Portfolios: { name: "بورتفوليوز", what: "شغلك وحكايتك، في صفحة الناس تفتكرها.", yours: "البورتفوليو بتاعك هنا" },
    },
    before: "المشاريع اللي قبلها",
    after: "المشاريع اللي بعدها",
    start: "ابدأ مشروعك",
  },
};

/** All our projects, one kind under the other. */
export default function Shelves({ lang, items }: { lang: Lang; items: WorkItem[] }) {
  const t = T[lang];
  return (
    <section id="featured" data-anchor aria-labelledby="work-title" className="overflow-hidden bg-paper py-16 md:py-24">
      <div className="mx-auto max-w-[1580px] px-4 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <h2 id="work-title" className="shout text-[clamp(2.3rem,6vw,6rem)]">{t.title}</h2>
          <Link href={to(lang, "/work")} className="btn btn-dark">{t.all(items.length)}</Link>
        </div>
        {SECTIONS.map((name) => {
          const shown = items.filter((item) => item.section === name);
          return shown.length > 0 && <Shelf key={name} lang={lang} name={name} items={shown} />;
        })}
      </div>
    </section>
  );
}

/** One kind of project, four at a time; a longer shelf flips sideways. */
function Shelf({ lang, name, items }: { lang: Lang; name: Section; items: WorkItem[] }) {
  const t = T[lang];
  const shelf = t.shelves[name];
  const rail = useRef<HTMLUListElement>(null);
  const [reach, setReach] = useState(1); // screens of cards whose pictures may load
  const [ends, setEnds] = useState({ start: true, end: false });
  const few = items.length < 4;

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const look = () => {
      const at = Math.abs(el.scrollLeft); // negative when reading right to left
      setEnds({ start: at < 8, end: at > el.scrollWidth - el.clientWidth - 8 });
      if (at > 8) setReach((was) => Math.max(was, Math.ceil(at / el.clientWidth) + 1));
    };
    look();
    el.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    return () => {
      el.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
    };
  }, []);

  const flip = (by: number) => {
    const el = rail.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: by * el.clientWidth * (lang === "ar" ? -1 : 1), behavior: calm ? "auto" : "smooth" });
  };

  return (
    <div data-shelf={name} className="mt-12 md:mt-16">
      <div className="flex items-end justify-between gap-6">
        <div>
          <h3 className="wide text-[clamp(1.7rem,3.2vw,3.1rem)] leading-tight">{shelf.name}</h3>
          <p className="mt-1 max-w-[60ch] font-medium leading-snug md:text-xl">{shelf.what}</p>
        </div>
        <div className={`flex shrink-0 gap-2 ${ends.start && ends.end ? "hidden" : ""}`}>
          <Flip label={`${t.before}: ${shelf.name}`} back off={ends.start} onClick={() => flip(-1)} />
          <Flip label={`${t.after}: ${shelf.name}`} off={ends.end} onClick={() => flip(1)} />
        </div>
      </div>
      <ul ref={rail} data-few={few} className="shelf no-scrollbar -mx-4 mt-2 px-4 pb-4 pt-4 md:-mx-10 md:px-10">
        {items.map((item, i) => (
          <li key={item.slug} className="snap-start">
            {/* four to a screen, and the next one */}
            <ProjectCard lang={lang} item={item} bare={i > reach * 4} sizes="(min-width: 1024px) 300px, 44vw" />
          </li>
        ))}
        {few && (
          <li className="shelf-yours snap-start" data-after={items.length % 2} style={{ "--left": 4 - items.length } as React.CSSProperties}>
            <Link href="#contact" className="flex h-full min-h-36 flex-col items-center justify-center gap-3 rounded-[clamp(16px,1.8vw,28px)] border-[3px] border-dashed border-teal p-4 text-center transition-colors hover:bg-teal hover:text-on-teal">
              <span className="shout text-[clamp(1.4rem,3.4vw,3.6rem)]">{shelf.yours}</span>
              <span className="link font-semibold">{t.start}</span>
            </Link>
          </li>
        )}
      </ul>
    </div>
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
