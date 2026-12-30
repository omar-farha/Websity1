import Image from "next/image";
import Link from "next/link";
import { countTypes, workHref, type WorkItem } from "@/app/lib/portfolio";
import { hostOf } from "@/app/lib/site";

// The words of the city page. Every section names, with data-chapter, the
// place in the city it is told from; see BEAT in app/city/City.ts.

export const SERVICES = [
  { title: "Website Design", text: "A look that belongs to you, drawn screen by screen before any code is written.", match: /restaurant|fashion/i },
  { title: "Web Development", text: "Fast, sturdy websites that work on every phone, tablet and desktop.", match: /corporate|personal|portfolio/i },
  { title: "E-commerce", text: "Online stores and Shopify shops where browsing, bag and checkout feel easy.", match: /e-?commerce|store/i },
  { title: "Custom Platforms", text: "Booking, listings, accounts and payments, shaped around how you work.", match: /booking|rental/i },
  { title: "Dashboards & Systems", text: "One place to run orders, clients, content and money.", match: /platform|system|dashboard/i },
  { title: "Digital Experiences", text: "3D, motion and interaction for the moments people should remember. Like this city.", match: /./ },
];

const STEPS = [
  { title: "Discover", text: "We stake out the plot: what you need, who it's for, and what it has to do." },
  { title: "Design", text: "We draw it. You see every screen before anything is built." },
  { title: "Build", text: "It goes up floor by floor, with updates while we work." },
  { title: "Launch", text: "Doors open. We stay around after the opening." },
];

const POINTS = [
  { title: "Who we are", text: "An independent digital studio for website design, development, e-commerce and custom digital experiences." },
  { title: "What we believe", text: "A website should feel like the business it belongs to. No two of ours look alike." },
  { title: "What's different", text: "One studio handles both the design and the code, so what you approve is what goes live." },
  { title: "How we work", text: "You get a clear timeline before we start, updates while we build, and support after launch." },
];

export function CityHero() {
  return (
    <section id="top" data-chapter={0} className="flex h-svh min-h-[560px] items-center justify-center px-5 pt-[56px] md:px-10">
      <div data-panel className="glass pointer-events-auto w-full max-w-[600px] p-5 text-center sm:p-8 lg:p-9">
        <h1 className="wide text-[clamp(1.6rem,7.2vw,2.3rem)] !leading-[1.04] sm:text-[clamp(2.1rem,2.95vw,2.95rem)]">
          {/* Fixed lines: the panel keeps its height when the font arrives. */}
          {["We don\u2019t just", "build websites.", "We build digital", "experiences."].map((line, i) => (
            <span key={line} className="rise whitespace-nowrap">
              <span style={{ animationDelay: `${i * 0.06}s` }}>{line} </span>
            </span>
          ))}
        </h1>
        <p className="mx-auto mt-4 max-w-[44ch] leading-snug text-ink/85 sm:text-lg lg:mt-5">
          We turn ambitious ideas into extraordinary digital experiences. Every screen in this city is one of our
          projects.
        </p>
        <div className="mt-6 flex items-center justify-center gap-2 sm:gap-3">
          <a href="#featured" className="btn btn-primary cut whitespace-nowrap max-sm:flex-1 max-sm:!px-1 max-sm:!text-[15px]">
            Explore our work
          </a>
          <a href="#contact" className="btn btn-quiet cut whitespace-nowrap max-sm:flex-1 max-sm:!px-1 max-sm:!text-[15px]">
            Start a project
          </a>
        </div>
        <a href="#all-work" className="link mt-2 inline-flex min-h-11 items-center text-ink/80">
          Skip intro
        </a>
      </div>
    </section>
  );
}

/** Text beside a building on wide screens, under it on phones. */
function Beside({ right, children }: { right: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`mx-auto flex h-full max-w-[1600px] flex-col justify-end px-4 pb-5 md:px-10 md:pb-10 lg:flex-row lg:items-center lg:pb-0 lg:pt-[56px] ${
        right ? "lg:justify-end" : "lg:justify-start"
      }`}
    >
      <div data-panel className="glass pointer-events-auto p-5 sm:p-7 lg:w-[34%] lg:min-w-[360px] lg:p-9">
        {children}
      </div>
    </div>
  );
}

/** The same picture in the text, for devices that cannot show the city. */
function Still({ item }: { item?: WorkItem }) {
  if (!item) return null;
  return (
    <span className="only-still relative mb-5 block aspect-video overflow-hidden rounded-2xl">
      <Image src={item.image} alt="" fill loading="lazy" sizes="(min-width: 1024px) 30vw, 90vw" className="object-cover object-top" />
    </span>
  );
}

export function CityProject({ item, index }: { item: WorkItem; index: number }) {
  return (
    <article data-chapter={index + 1} className="h-svh overflow-hidden">
      <Beside right={index % 2 === 0}>
        <Still item={item} />
        <p className="text-ink/80">{item.kind}</p>
        <h2 className="wide mt-1.5 text-[clamp(1.9rem,3.4vw,3.7rem)]">{item.name}</h2>
        <p className="mt-3 max-w-[38ch] leading-snug text-ink/85 md:text-lg">{item.summary}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href={`/projects/${item.slug}`} data-enter={index} className="btn btn-primary cut">
            Explore project
            <span className="sr-only">: {item.name}</span>
          </Link>
          {item.live && (
            <a href={item.live} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center">
              Visit live site
              <span className="sr-only"> of {item.name} (opens in a new tab)</span>
            </a>
          )}
        </div>
      </Beside>
    </article>
  );
}

export function CityMap({ items }: { items: WorkItem[] }) {
  return (
    <section id="all-work" data-chapter={4} className="flex h-svh min-h-[560px] items-center justify-center px-5 pt-[56px]">
      <div data-panel className="glass pointer-events-auto w-full max-w-[540px] p-5 text-center sm:p-8">
        <h2 className="wide text-[clamp(1.7rem,3.2vw,3rem)]">{items.length} projects. Pick a building.</h2>
        <ul className="mt-4 grid grid-cols-2 justify-center gap-2 sm:flex sm:flex-wrap">
          {countTypes(items).map(({ name, count }) => (
            <li key={name}>
              <Link
                href={workHref(name)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink/25 px-3 text-sm leading-tight sm:px-4 sm:text-[15px] transition-colors hover:border-deep hover:text-deep"
              >
                {name}
                <span className="tabular-nums text-ink/70">{count}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/work" className="btn btn-primary cut mt-5">
          See all projects
        </Link>
      </div>
    </section>
  );
}

export function CityServices({ items, floors }: { items: WorkItem[]; floors: number[] }) {
  return (
    <section id="services" aria-labelledby="services-title">
      {SERVICES.map((service, i) => (
        <article key={service.title} data-chapter={5 + i} className="h-[92svh] min-h-[520px]">
          <Beside right={false}>
            {i === 0 ? (
              <h2 id="services-title" className="mb-3 text-ink/80 md:text-lg">
                What we create, floor by floor
              </h2>
            ) : null}
            <Still item={items[floors[i]]} />
            <div className="flex gap-5">
              <Floors at={i} />
              <div>
                <h3 className="wide text-[clamp(1.7rem,3vw,3.2rem)]">{service.title}</h3>
                <p className="mt-3 max-w-[38ch] leading-snug text-ink/85 md:text-lg">{service.text}</p>
                {items[floors[i]] && (
                  <p className="mt-4 text-ink/75">
                    On screen:{" "}
                    <Link href={`/projects/${items[floors[i]].slug}`} className="link text-ink">
                      {items[floors[i]].name}
                    </Link>
                  </p>
                )}
              </div>
            </div>
          </Beside>
        </article>
      ))}
    </section>
  );
}

/** Which floor of the tower this is, bottom to top. */
function Floors({ at }: { at: number }) {
  return (
    <span className="mt-1.5 flex shrink-0 flex-col-reverse gap-1 self-start" aria-hidden>
      {SERVICES.map((s, i) => (
        <span key={s.title} className={`block h-2.5 w-7 rounded-[2px] ${i === at ? "bg-teal" : "bg-ink/20"}`} />
      ))}
    </span>
  );
}

export function CityStudio({ items, showcase }: { items: WorkItem[]; showcase?: WorkItem }) {
  const live = items.filter((item) => item.live).length;
  return (
    <>
      <section id="studio" data-anchor data-chapter={11} className="flex min-h-svh items-center px-4 py-24 md:px-10">
        <div data-panel className="glass pointer-events-auto mx-auto max-w-[1240px] p-6 md:p-12">
          <h2 className="semi-wide max-w-[24ch] text-[clamp(1.7rem,3.6vw,3.7rem)] leading-[1.06]">
            We bring ambitious ideas to life through design, technology, and experiences that matter.
          </h2>
          <p className="mt-5 max-w-[52ch] text-lg leading-snug text-ink/85">
            {items.length} projects in our portfolio. {live} of them are live, so you can open them and judge for yourself.
          </p>
          <dl className="mt-9 grid gap-x-10 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
            {POINTS.map((point) => (
              <div key={point.title}>
                <dt className="semi-wide text-lg">{point.title}</dt>
                <dd className="mt-1.5 leading-relaxed text-ink/80">{point.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="process" aria-labelledby="process-title">
        {STEPS.map((step, i) => (
          <article key={step.title} data-chapter={12 + i} className="h-[92svh] min-h-[520px]">
            <Beside right>
              {i === 0 ? (
                <h2 id="process-title" className="mb-3 text-ink/80 md:text-lg">
                  How a site gets built
                </h2>
              ) : null}
              {i === 3 && <Still item={showcase} />}
              <h3 className="wide text-[clamp(1.9rem,3.4vw,3.7rem)]">
                <span className="mr-3 text-deep">{i + 1}</span>
                {step.title}
              </h3>
              <p className="mt-3 max-w-[38ch] leading-snug text-ink/85 md:text-lg">{step.text}</p>
              {i === 3 && showcase?.live && (
                <a href={showcase.live} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-flex min-h-11 items-center break-all">
                  {hostOf(showcase.live)}
                </a>
              )}
            </Beside>
          </article>
        ))}
      </section>
    </>
  );
}

/** The last plot in the city is empty; the building drawn on it is theirs. */
export function CityFinale() {
  return (
    <section id="start" data-chapter={16} className="flex h-[110svh] min-h-[620px] items-start justify-center px-5 pt-[calc(5svh+84px)]">
      <div data-panel className="glass pointer-events-auto w-full max-w-[680px] p-6 text-center sm:p-9">
        <h2 className="wide text-[clamp(1.8rem,3.8vw,3.8rem)]">Your next big idea starts here.</h2>
        <p className="mt-3 text-ink/85 md:text-xl">This plot is still free. Let&apos;s create something extraordinary together.</p>
        <a href="#contact" className="btn btn-primary cut mt-5">
          Start your project
        </a>
      </div>
    </section>
  );
}
