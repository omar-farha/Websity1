"use client";

import Link from "next/link";
import { useState } from "react";
import Cover from "@/app/components/site/Cover";
import Devices from "@/app/components/site/Devices";
import Versus from "@/app/components/site/Versus";
import { to, type Lang } from "@/app/lib/lang";
import { lookOf } from "@/app/lib/looks";

export type Rebrand = { slug: string; name: string; before: string; after: string; phone: string | null };

const T = {
  en: {
    before: "Before",
    after: "After",
    versus: "versus",
    text: "They already had a website. Then they came to us.",
    see: "See what we made of it",
    back: "See the old one",
    pick: "Choose a brand",
    open: "See the project",
    sample: "Only you see this here. The live site shows it once you add a Before picture in the dashboard.",
  },
  ar: {
    before: "قبل",
    after: "بعد",
    versus: "ضد",
    text: "كان عندهم موقع أصلًا. وبعدين جولنا.",
    see: "شوف بقى إزاي",
    back: "شوف كان إزاي",
    pick: "اختار براند",
    open: "شوف المشروع",
    sample: "الجزء ده ظاهر ليك هنا بس. هيظهر على الموقع لما تضيف صورة «قبل» من الداشبورد.",
  },
};

/** Websites we redid: the old one fills the laptop until the button is pressed. */
export default function Rebrands({ lang, items, sample }: { lang: Lang; items: Rebrand[]; sample: boolean }) {
  const t = T[lang];
  const [at, setAt] = useState(0);
  const [after, setAfter] = useState(false);
  const item = items[at];
  const look = lookOf(item.slug);

  return (
    <section
      id="rebrands"
      data-anchor
      data-after={after}
      aria-labelledby="rebrands-title"
      className="rebrand px-4 pb-10 pt-24 md:px-10 md:pb-12 md:pt-[100px]"
      style={{ "--wall": look.wall, "--on-wall": look.text } as React.CSSProperties}
    >
      <div className="mx-auto max-w-[1500px] text-center">
        <h2 id="rebrands-title" className="shout flex flex-wrap items-center justify-center gap-x-[0.3em] text-[clamp(2.6rem,min(6.4vw,11svh),6.6rem)]">
          <span className="rebrand-word" data-on={!after}>{t.before}</span>
          <Versus label={t.versus} className="-rotate-6" />
          <span className="rebrand-word" data-on={after}>{t.after}</span>
        </h2>
        <p className="mt-3 text-lg font-medium md:text-xl">{t.text}</p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button type="button" aria-pressed={after} onClick={() => setAfter(!after)} className="btn btn-primary !min-h-14 !px-8 text-lg">
            {after ? t.back : t.see}
          </button>
        </div>
        {items.length > 1 && (
          <div role="group" aria-label={t.pick} className="mt-5 flex flex-wrap justify-center gap-2">
            {items.map((it, i) => (
              <button
                key={it.slug}
                type="button"
                aria-pressed={i === at}
                onClick={() => {
                  setAt(i);
                  setAfter(false);
                }}
                className={`min-h-12 rounded-full border-2 border-[#07191e] px-5 font-bold ${i === at ? "bg-[#07191e] text-white" : "bg-white text-[#07191e]"}`}
              >
                <bdi>{it.name}</bdi>
              </button>
            ))}
          </div>
        )}
        <div className="relative rebrand-stage mx-auto mt-6 max-md:-mx-3 md:mt-7">
          <Devices key={item.slug} laptop={item.after} phone={item.phone} sizes="(min-width: 1024px) 860px, 88vw">
            <span className="rebrand-old">
              <Cover src={item.before} sizes="(min-width: 1024px) 1160px, 88vw" className="h-full w-full object-cover object-left-top" />
            </span>
          </Devices>
        </div>
        <Link href={to(lang, `/projects/${item.slug}`)} className="btn btn-light mt-8">{t.open}</Link>
        {sample && <p className="mx-auto mt-6 w-fit rounded-xl border-2 border-dashed border-current px-4 py-2 font-medium">{t.sample}</p>}
      </div>
    </section>
  );
}
