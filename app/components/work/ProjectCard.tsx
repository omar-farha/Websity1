import Link from "next/link";
import Devices from "@/app/components/site/Devices";
import { to, type Lang } from "@/app/lib/lang";
import type { WorkItem } from "@/app/lib/portfolio";

const T = {
  en: { peek: "Take a look", live: "Live website", tab: "(opens in a new tab)" },
  ar: { peek: "بص عليه", live: "افتح الموقع", tab: "(بيفتح في صفحة جديدة)" },
};
const WALLS = ["#0fc6c5", "#d4f1f0", "#067a7b", "#45f5ed"];

type Props = { lang: Lang; item: WorkItem; index: number; sizes: string; /** Hold the pictures back until the card is near. */ bare?: boolean; eager?: boolean; full?: boolean };

/** One project on its laptop and phone. `full` adds its summary and live link. */
export default function ProjectCard({ lang, item, index, sizes, bare, eager, full }: Props) {
  const t = T[lang];
  const Name = full ? "h2" : "h3";
  return (
    <article data-tilt data-say={t.peek} className="project-card slab tilt relative flex h-full flex-col overflow-hidden bg-card">
      <span className="block border-b-2 border-[var(--edge)] px-[6%] pb-[7%] pt-[8%]" style={{ background: WALLS[index % WALLS.length] }}>
        {bare ? <span className="block aspect-[1.52]" /> : <Devices laptop={item.image} phone={item.mobileImage} sizes={sizes} eager={eager} />}
      </span>
      <span className={`flex flex-1 flex-col ${full ? "p-5 md:p-6" : "p-3 md:p-5"}`}>
        <Name className={`wide [overflow-wrap:anywhere] ${full ? "text-2xl" : "text-[1.05rem] leading-tight md:text-[1.35rem]"}`}>
          {/* the name's link covers the whole card */}
          <Link href={to(lang, `/projects/${item.slug}`)} prefetch={false} className="after:absolute after:inset-0 after:content-['']">
            <bdi>{item.name}</bdi>
          </Link>
        </Name>
        <span className={`mt-1 text-smoke ${full ? "" : "text-sm leading-snug md:text-base"}`} dir="auto">{item.kind}</span>
        {full && <span className="mt-3 leading-relaxed text-ink/80" dir="auto">{item.summary}</span>}
        {full && item.live && (
          <a href={item.live} target="_blank" rel="noopener noreferrer" className="link relative z-10 mt-auto inline-flex min-h-11 items-center self-start pt-2">
            {t.live}
            <span className="sr-only"> {item.name} {t.tab}</span>
          </a>
        )}
      </span>
    </article>
  );
}
