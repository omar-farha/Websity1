"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import InView from "@/app/components/site/InView";
import { countTypes, type WorkItem } from "@/app/lib/portfolio";

const PAGE = 24;

// Rows alternate wide/narrow so the grid reads like a spread, not a table.
const SPANS = ["lg:col-span-7", "lg:col-span-5", "lg:col-span-5", "lg:col-span-7", "lg:col-span-6", "lg:col-span-6"];

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

function Card({ item, index, eager }: { item: WorkItem; index: number; eager: boolean }) {
  const href = `/projects/${item.slug}`;
  const span = SPANS[index % SPANS.length];
  const wide = span.endsWith("7");
  return (
    <InView as="li" className={`group relative flex flex-col ${span}`}>
      <div className="cut cut-lg relative aspect-[16/10] bg-line p-px transition-colors duration-300 group-focus-within:bg-teal group-hover:bg-teal group-data-[on=true]:bg-teal lg:aspect-auto lg:h-[clamp(320px,29vw,470px)]">
        <div className="cut cut-lg relative h-full overflow-hidden bg-mist">
          <Image
            src={item.image}
            alt={`${item.name} website`}
            fill
            priority={eager}
            sizes={wide ? "(min-width: 1024px) 56vw, 100vw" : "(min-width: 1024px) 42vw, 100vw"}
            className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03] group-data-[on=true]:scale-[1.03]"
          />
          {wide && item.mobileImage && (
            <span className="absolute -bottom-[8%] right-[6%] block aspect-[39/80] h-[76%] overflow-hidden rounded-lg border-2 border-[#16252b] shadow-[0_20px_50px_rgb(7_60_66/0.3)] transition-transform duration-700 ease-out group-hover:-translate-y-[6%] group-data-[on=true]:-translate-y-[10%] lg:rounded-2xl lg:border-4">
              <Image src={item.mobileImage} alt="" fill sizes="180px" className="object-cover object-top" />
            </span>
          )}
        </div>
      </div>
      <div className="mt-5 flex flex-1 flex-col">
        <h2 className="semi-wide text-2xl md:text-[1.75rem]">
          {/* The title's link covers the whole card. */}
          <Link href={href} className="after:absolute after:inset-0 after:content-['']">
            {item.name}
          </Link>
        </h2>
        <p className="mt-1 text-smoke">{item.kind}</p>
        <p className="mt-3 max-w-[56ch] leading-relaxed text-ink/75">{item.summary}</p>
        <div className="mt-2 flex flex-wrap gap-x-7">
          <span className="link inline-flex min-h-11 items-center group-hover:text-deep group-data-[on=true]:text-deep" aria-hidden>
            View project
          </span>
          {item.live && (
            <a
              href={item.live}
              target="_blank"
              rel="noopener noreferrer"
              className="link relative z-10 inline-flex min-h-11 items-center text-ink/75"
            >
              Live website
              <span className="sr-only"> of {item.name} (opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
    </InView>
  );
}

export default function WorkBrowser({ items }: { items: WorkItem[] }) {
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
      const text = plain([item.name, item.kind, ...item.types, ...item.tags, item.summary, item.description].join(" "));
      return words.every((word) => text.includes(word));
    });
  }, [items, type, query]);

  const reset = () => {
    setType(null);
    setQuery("");
  };

  return (
    <>
      <div className="mt-10 grid gap-5 lg:grid-cols-[1fr_320px] lg:items-end lg:gap-12">
        <div role="group" aria-label="Filter by type" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0">
          {[{ name: null, count: items.length }, ...types].map((t) => {
            const on = type === t.name;
            return (
              <button
                key={t.name ?? "all"}
                type="button"
                aria-pressed={on}
                onClick={() => setType(t.name)}
                className={`cut inline-flex min-h-12 shrink-0 items-center gap-2 px-5 font-medium transition-colors [--cut:8px] ${
                  on ? "bg-teal text-on-teal focus-visible:!outline-on-teal" : "bg-mist text-ink hover:bg-line"
                }`}
              >
                {t.name ?? "All projects"}
                <span className={`tabular-nums ${on ? "text-on-teal/75" : "text-smoke"}`}>{t.count}</span>
              </button>
            );
          })}
        </div>
        <div>
          <label htmlFor="work-search" className="sr-only">
            Search projects
          </label>
          <input
            id="work-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects"
            maxLength={80}
            className="field placeholder:text-smoke"
          />
        </div>
      </div>

      <p className="mt-6 text-smoke" role="status">
        {found.length === items.length
          ? `Showing all ${items.length} projects`
          : `${found.length} of ${items.length} projects`}
      </p>

      {found.length > 0 ? (
        <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-14 md:gap-y-20 lg:grid-cols-12">
          {found.slice(0, limit).map((item, i) => (
            <Card key={item.slug} item={item} index={i} eager={i === 0} />
          ))}
        </ul>
      ) : (
        <div className="py-20">
          <h2 className="semi-wide text-3xl [overflow-wrap:anywhere]">
            {query.trim() ? `Nothing matches “${query.trim()}”` : "No projects of this type yet"}
          </h2>
          <p className="mt-3 text-ink/75">Try a shorter word, or go back to everything.</p>
          <button type="button" onClick={reset} className="btn btn-primary cut mt-7">
            Show all projects
          </button>
        </div>
      )}

      {found.length > limit && (
        <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="btn btn-quiet cut mt-14">
          Show {Math.min(PAGE, found.length - limit)} more
        </button>
      )}
    </>
  );
}
