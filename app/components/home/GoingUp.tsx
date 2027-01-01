"use client";

import { useEffect, useRef } from "react";
import type { Lang } from "@/app/lib/lang";

const T = {
  en: {
    title: "Your site goes up like a building",
    live: "Now open",
    yours: "YOURS",
    windows: "Try the windows",
    steps: [
      ["Discover", "We stake out the plot: what you need, who it's for, and what it has to do."],
      ["Design", "We draw it. You see every screen before anything is built."],
      ["Build", "It goes up floor by floor, with updates while we work."],
      ["Launch", "Doors open. We stay around after the opening."],
    ],
  },
  ar: {
    title: "موقعك بيتبني زي العمارة",
    live: "افتتحنا",
    yours: "بتاعك",
    windows: "دوس على الشبابيك",
    steps: [
      ["نسمعك", "بنحدد الأرض: محتاج إيه، ولمين، والموقع لازم يعمل إيه."],
      ["نرسم", "بنرسمه، وتشوف كل شاشة قبل ما نبني أي حاجة."],
      ["نبني", "بيطلع دور دور، وإنت متابع معانا."],
      ["نفتح", "الموقع ينزل لايف، وإحنا جنبك بعد الافتتاح."],
    ],
  },
};
const FLOORS = [0, 1, 2, 3, 4];

/** Windows switch on and off as the pointer, or a finger, meets them. */
const lights = (e: React.PointerEvent | React.MouseEvent) => {
  const at = e.target as SVGElement;
  if (e.type === "click" && window.matchMedia("(hover: hover)").matches) return;
  if (e.type !== "click" && (e as React.PointerEvent).pointerType === "touch") return;
  if ("window" in at.dataset) at.toggleAttribute("data-dark");
};

/** How a site gets built: a drawn building that goes up with the scroll. */
export default function GoingUp({ lang }: { lang: Lang }) {
  const t = T[lang];
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const site = ref.current;
    if (!site) return;
    const onScroll = () => {
      const box = site.getBoundingClientRect();
      const spare = box.height - window.innerHeight;
      const at = spare > 80 ? Math.min(1, Math.max(0, -box.top / spare)) : 1;
      site.dataset.step = String(Math.min(4, 1 + Math.floor(at * 4)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section ref={ref} id="studio" data-step="1" aria-labelledby="site-title" className="site-steps sheet-ink relative rounded-[36px]">
      <div className="site-hold mx-auto grid max-w-[1580px] content-center gap-4 px-4 pb-6 pt-[92px] md:px-10 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="max-lg:order-2">
          <h2 id="site-title" className="shout text-[clamp(1.7rem,4.4vw,4.4rem)]">{t.title}</h2>
          <ol className="mt-4 md:mt-8">
            {t.steps.map(([name, text], i) => (
              <li key={name} className="border-t-2 border-white/20 py-2 md:py-3.5">
                <h3 className="wide flex gap-4 text-xl md:text-3xl">
                  <span className="w-6 text-teal">{i + 1}</span>
                  {name}
                </h3>
                <p className="ps-10 text-base font-medium leading-snug text-white/85 md:text-lg"><span>{text}</span></p>
              </li>
            ))}
          </ol>
        </div>
        <svg viewBox="0 0 520 500" className="going-up mx-auto h-[36svh] w-full lg:h-[72svh]" fill="none" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" aria-hidden data-say={t.windows} onPointerOver={lights} onClick={lights}>
          <path d="M10 470h500" stroke="#fff" />
          <path className="plot" d="M90 470v-22h340v22" stroke="#0fc6c5" strokeDasharray="12 12" />
          <g className="draft" stroke="#0fc6c5">
            <path pathLength="1" d="M100 470V110h320v360" />
            <path pathLength="1" d="M100 182h320M100 254h320M100 326h320M100 398h320" />
            <path pathLength="1" d="M180 110v360M260 110v360M340 110v360" />
          </g>
          {FLOORS.map((f) => (
            <g key={f} className="floor" style={{ transitionDelay: `${f * 110}ms` }}>
              <rect x="100" y={398 - f * 72} width="320" height="72" fill={f % 2 ? "#fff" : "#0fc6c5"} stroke="#07191e" />
              {[0, 1, 2, 3].map((w) => (
                <rect key={w} data-window="" x={118 + w * 76} y={414 - f * 72} width="56" height="40" rx="4" fill={f % 2 ? "#0fc6c5" : "#fff"} stroke="#07191e" />
              ))}
            </g>
          ))}
          <g className="crane" stroke="#fff">
            <path d="M462 470V40M490 470V40M462 40h28M462 100l28-30M462 160l28-30M462 220l28-30M462 280l28-30M462 340l28-30M462 400l28-30M490 52H210M476 40V16L330 52" />
            <path className="hook" d="M260 52v34M246 86h28v18h-28z" fill="#0fc6c5" />
          </g>
          <g className="opening">
            <rect x="78" y="128" width="364" height="190" rx="12" fill="#fff" stroke="#07191e" />
            <rect x="92" y="142" width="336" height="162" rx="5" fill="#0fc6c5" stroke="none" />
            <text x="260" y={lang === "ar" ? 246 : 245} textAnchor="middle" fill="#07191e" stroke="none" className="shout" fontSize={lang === "ar" ? 108 : 66}>{t.yours}</text>
            <rect x="222" y="392" width="76" height="78" fill="#07191e" stroke="#fff" />
            <path d="M206 392h108l-10-26h-88z" fill="#fff" stroke="#07191e" />
            <g className="live">
              <rect x="316" y="92" width="150" height="52" rx="26" fill="#0fc6c5" stroke="#07191e" />
              <text x="391" y="126" textAnchor="middle" fill="#07191e" stroke="none" fontSize="23" fontWeight="800">{t.live}</text>
            </g>
          </g>
        </svg>
      </div>
    </section>
  );
}
