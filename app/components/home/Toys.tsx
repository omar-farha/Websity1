"use client";

import { useState } from "react";
import type { Lang } from "@/app/lib/lang";

const T = {
  en: {
    paint: "Change the look",
    looks: ["Teal look", "Dark look", "Light look"],
    add: "Add to cart",
    cart: "In the cart",
    pick: "Pick a day",
    booked: (d: number) => `Booked for the ${d}th`,
    move: "Slide to see busier days",
  },
  ar: {
    paint: "غيّر الشكل",
    looks: ["شكل تركواز", "شكل غامق", "شكل فاتح"],
    add: "ضيف للسلة",
    cart: "في السلة",
    pick: "اختار يوم",
    booked: (d: number) => `اتحجز يوم ${d}`,
    move: "حرّك وشوف الزحمة",
  },
};
const LOOKS = [
  { page: "#0fc6c5", ink: "#07191e", box: "#ffffff" },
  { page: "#07191e", ink: "#ffffff", box: "#45f5ed" },
  { page: "#ffffff", ink: "#07191e", box: "#0fc6c5" },
];
const DAYS = [11, 12, 13, 14, 15, 16, 17, 18];

/** Small working pieces of the things we build, to play with. */
export default function Toy({ kind, lang }: { kind: number; lang: Lang }) {
  const t = T[lang];
  const [n, setN] = useState(kind === 3 ? 45 : 0);

  if (kind === 0) {
    const look = LOOKS[n];
    return (
      <div className="toy" style={{ background: "#fff" }}>
        <div className="toy-page" data-look={n} style={{ background: look.page, color: look.ink }} aria-hidden>
          <i className="toy-pic" style={{ background: look.box }} />
          <i className="toy-line w-full" />
          <i className="toy-line w-2/3" />
          <i className="toy-cta" style={{ background: look.box }} />
        </div>
        <div role="group" aria-label={t.paint} className="mt-3 flex justify-center gap-1">
          {LOOKS.map((l, i) => (
            <button key={i} type="button" aria-label={t.looks[i]} aria-pressed={n === i} onClick={() => setN(i)} className="grid h-11 w-11 place-items-center">
              <span className="h-7 w-7 rounded-full border-2 border-[#07191e] transition-transform" style={{ background: l.page, transform: n === i ? "scale(1.25)" : undefined }} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (kind === 1)
    return (
      <div className="toy flex flex-col items-center justify-between gap-3 bg-white">
        <svg key={n} viewBox="0 0 120 112" className={`h-28 w-32 md:h-32 ${n ? "bag-hop" : ""}`} fill="none" stroke="#07191e" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
          {n > 0 && <rect className="bag-drop" x="48" y="14" width="24" height="24" rx="5" fill="#45f5ed" />}
          <path d="M20 40h80l6 66H14z" fill="#0fc6c5" />
          <path d="M42 54V32a18 18 0 0136 0v22" />
          <text x="60" y="88" textAnchor="middle" fill="#07191e" stroke="none" fontSize="30" fontWeight="900">{n}</text>
        </svg>
        <p className="sr-only" aria-live="polite">{t.cart}: {n}</p>
        <button type="button" onClick={() => setN((v) => (v + 1) % 100)} className="btn btn-primary !min-h-11 w-full !px-3">{t.add}</button>
      </div>
    );

  if (kind === 2)
    return (
      <div className="toy bg-white">
        <p className="mb-2 min-h-6 text-center font-bold" aria-live="polite">{n ? t.booked(n) : t.pick}</p>
        <div className="grid grid-cols-4 gap-1.5">
          {DAYS.map((d) => (
            <button key={d} type="button" aria-pressed={n === d} onClick={() => setN(n === d ? 0 : d)} className="toy-day">
              {d}
            </button>
          ))}
        </div>
      </div>
    );

  return (
    <div className="toy flex flex-col justify-end bg-white">
      <div className="flex h-28 items-end gap-2 border-b-[3px] border-[#07191e] md:h-32" aria-hidden>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} className="toy-bar" style={{ transform: `scaleY(${Math.max(0.08, Math.min(1, 0.12 + (n / 100) * (0.45 + i * 0.09) + Math.sin(i * 2.1 + n / 16) * 0.13))})`, background: i % 2 ? "#07191e" : "#0fc6c5" }} />
        ))}
      </div>
      <input type="range" min={0} max={100} value={n} onChange={(e) => setN(+e.target.value)} aria-label={t.move} className="toy-range mt-1 h-11 w-full" />
    </div>
  );
}
