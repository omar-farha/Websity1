"use client";

import { useEffect, useMemo, useState } from "react";
import type { Lang } from "@/app/lib/lang";
import ProjectCard from "./ProjectCard";
import { countTypes, type WorkItem } from "@/app/lib/portfolio";

const PAGE = 24;

const T = {
  en: {
    filter: "Filter by type",
    every: "All projects",
    search: "Search projects",
    all: (n: number) => `Showing all ${n} projects`,
    some: (n: number, of: number) => `${n} of ${of} projects`,
    none: (q: string) => `Nothing matches “${q}”`,
    empty: "No projects of this type yet",
    hint: "Try a shorter word, or go back to all projects.",
    reset: "Show all projects",
    more: (n: number) => `Show ${n} more`,
  },
  ar: {
    filter: "فلترة بالنوع",
    every: "كل المشاريع",
    search: "دوّر في المشاريع",
    all: (n: number) => `كل المشاريع ظاهرة، عددها ${n}`,
    some: (n: number, of: number) => `${n} من ${of} مشروع`,
    none: (q: string) => `مفيش حاجة باسم «${q}»`,
    empty: "لسه مفيش مشاريع من النوع ده",
    hint: "جرّب كلمة أقصر، أو ارجع لكل المشاريع.",
    reset: "ورّيني كل المشاريع",
    more: (n: number) => `ورّيني ${n} كمان`,
  },
};

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f]/g, "")
    .replace(/[ةا](?=[\s،.]|$)/g, "ه") // the same sound, spelled both ways
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export default function WorkBrowser({ lang, items, typeNames }: { lang: Lang; items: WorkItem[]; typeNames: Record<string, string> }) {
  const t = T[lang];
  const types = useMemo(() => countTypes(items), [items]);
  const [type, setType] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [ready, setReady] = useState(false);

  // The address holds the filter, so it can be linked, shared and gone back to.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get("type");
    if (wanted && types.some((t) => t.name === wanted)) setType(wanted);
    setQuery(params.get("q") ?? "");
    setReady(true);
  }, [types]);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    if (query.trim()) params.set("q", query.trim());
    const next = `${window.location.pathname}${params.size ? `?${params}` : ""}`;
    if (next !== window.location.pathname + window.location.search) window.history.replaceState(null, "", next);
    setLimit(PAGE);
  }, [type, query, ready]);

  const found = useMemo(() => {
    const words = plain(query).split(" ").filter(Boolean);
    return items.filter((item) => {
      if (type && !item.types.includes(type)) return false;
      const text = plain([item.name, item.kind, item.also, ...item.types, ...item.types.map((n) => typeNames[n] ?? ""), ...item.tags, item.summary, item.description].join(" "));
      return words.every((word) => text.includes(word));
    });
  }, [items, type, query, typeNames]);

  const reset = () => {
    setType(null);
    setQuery("");
  };

  return (
    <>
      <div className="mt-10 grid gap-5 lg:grid-cols-[1fr_320px] lg:items-end lg:gap-12">
        <div role="group" aria-label={t.filter} className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0">
          {[{ name: null, count: items.length }, ...types].map((kind) => {
            const on = type === kind.name;
            return (
              <button
                key={kind.name ?? "all"}
                type="button"
                aria-pressed={on}
                onClick={() => setType(kind.name)}
                className={`inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 border-[var(--edge)] px-5 font-bold transition-colors ${
                  on ? "bg-teal text-on-teal focus-visible:!outline-on-teal" : "bg-card text-ink hover:bg-mist"
                }`}
              >
                {kind.name ? (typeNames[kind.name] ?? kind.name) : t.every}
                <span className={`tabular-nums ${on ? "text-on-teal/75" : "text-smoke"}`}>{kind.count}</span>
              </button>
            );
          })}
        </div>
        <div>
          <label htmlFor="work-search" className="sr-only">
            {t.search}
          </label>
          <input
            id="work-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            maxLength={80}
            className="field placeholder:text-smoke"
          />
        </div>
      </div>

      <p className="mt-6 text-smoke" role="status">
        {found.length === items.length
          ? t.all(items.length)
          : t.some(found.length, items.length)}
      </p>

      {found.length > 0 ? (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 md:gap-8 xl:grid-cols-3">
          {found.slice(0, limit).map((item, i) => (
            <li key={item.slug}>
              <ProjectCard lang={lang} item={item} index={i} eager={i === 0} full sizes="(min-width: 1280px) 460px, (min-width: 640px) 46vw, 90vw" />
            </li>
          ))}
        </ul>
      ) : (
        <div className="py-20">
          <h2 className="semi-wide text-3xl [overflow-wrap:anywhere]">
            {query.trim() ? t.none(query.trim()) : t.empty}
          </h2>
          <p className="mt-3 text-ink/75">{t.hint}</p>
          <button type="button" onClick={reset} className="btn btn-primary mt-7">
            {t.reset}
          </button>
        </div>
      )}

      {found.length > limit && (
        <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="btn btn-quiet mt-14">
          {t.more(Math.min(PAGE, found.length - limit))}
        </button>
      )}
    </>
  );
}
