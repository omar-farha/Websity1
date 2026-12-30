import Link from "next/link";
import type { WorkItem } from "@/app/lib/portfolio";
import { countTypes, workHref } from "@/app/lib/portfolio";

/** The way out of the hall and into the complete, organised portfolio. */
export default function AllWorkStrip({ items, heading = "Three doors here." }: { items: WorkItem[]; heading?: string }) {
  return (
    <section id="all-work" data-chapter={4} data-anchor className="relative z-10 bg-paper px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto grid max-w-[1520px] items-end gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <div>
          <h2 className="wide text-[clamp(2.25rem,5.4vw,5.75rem)]">
            {heading} {items.length} projects in total.
          </h2>
          <Link href="/work" className="btn btn-primary cut mt-8">
            See all projects
          </Link>
        </div>
        <ul>
          {countTypes(items).map(({ name, count }) => (
            <li key={name} className="border-t border-line last:border-b">
              <Link
                href={workHref(name)}
                className="semi-wide group flex min-h-16 items-center justify-between gap-6 py-3 text-xl transition-colors hover:text-deep md:text-2xl"
              >
                {name}
                <span className="font-normal tabular-nums text-smoke transition-colors group-hover:text-deep">
                  {count}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
