import Image from "next/image";
import Link from "next/link";
import ClientSigns from "@/app/components/site/ClientSigns";
import { to, type Lang } from "@/app/lib/lang";
import type { WorkItem } from "@/app/lib/portfolio";
import type { Review } from "@/app/lib/reviews";

type Texts = { lang: Lang };

const HERO = {
  en: {
    title: ["It’s a crowded market.", "We make you stand out."],
    text: "We design and build websites, online stores, booking systems and dashboards. Every building here is a real site we made.",
    start: "Start a project",
    all: "All projects",
    hint: "Scroll to look around",
  },
  ar: {
    title: ["السوق زحمة.", "إحنا هنميّزك."],
    text: "بنصمم ونبرمج مواقع ومتاجر أونلاين وسيستمات حجز وداشبورد. وكل مبنى هنا موقع حقيقي إحنا عملناه.",
    start: "ابدأ مشروعك",
    all: "كل المشاريع",
    hint: "انزل بالسكرول واتفرج",
  },
};

export function Hero({ lang }: Texts) {
  const t = HERO[lang];
  return (
    <div className="mx-auto h-full max-w-[1600px] flex items-end justify-center px-3 pb-4 text-center md:pb-[7vh]">
      <div className="glass p-5 md:w-[min(46vw,640px)] md:p-8">
        <h1 className={`wide ${lang === "ar" ? "text-[clamp(2rem,9.6vw,2.5rem)] md:text-[clamp(2.2rem,3.4vw,3.6rem)]" : "text-[clamp(1.55rem,7vw,2rem)] md:text-[clamp(1.7rem,2.45vw,2.6rem)]"}`}>
          {t.title.map((line) => (
            <span key={line} className="block">
              {line}{" "}
            </span>
          ))}
        </h1>
        <p className="mt-3 leading-snug text-ink/85 md:mt-5 md:text-lg">{t.text}</p>
        <div className="mt-4 flex items-center justify-center gap-2 sm:gap-3 md:mt-6">
          <Link href="#contact" className="btn btn-primary whitespace-nowrap !min-h-12 max-sm:flex-1 max-sm:!px-2">
            {t.start}
          </Link>
          <Link href={to(lang, "/work")} className="btn btn-quiet whitespace-nowrap !min-h-12 max-sm:flex-1 max-sm:!px-2">
            {t.all}
          </Link>
        </div>
        <p className="tour-hint mt-4 items-center justify-center gap-2 text-smoke max-md:!hidden">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M8 2v11M3.5 8.5L8 13l4.5-4.5" />
          </svg>
          {t.hint}
        </p>
      </div>
    </div>
  );
}

export function Signs({ lang }: Texts) {
  return (
    <section id="after-tour" data-anchor aria-label={lang === "ar" ? "عملاءنا" : "Clients"} className="relative z-10 bg-paper pb-4 pt-10 md:pb-6 md:pt-16">
      <ClientSigns />
    </section>
  );
}

const TINTS = ["bg-[#dfe3e4] [[data-night]_&]:bg-[#1b2429]", "bg-[#f6e6cf] [[data-night]_&]:bg-[#2b2418]", "bg-[#bfe3e1] [[data-night]_&]:bg-[#0f3338]"];
const WORK = {
  en: { title: "Three more, up close", all: (n: number) => `All ${n} projects`, see: "See the project", open: "Open the site", tab: "(new tab)" },
  ar: { title: "وتلاتة كمان عن قرب", all: (n: number) => `كل المشاريع (${n})`, see: "شوف المشروع", open: "افتح الموقع", tab: "(صفحة جديدة)" },
};

/** Three projects as sheets that slide over one another. */
export function Work({ lang, items, count }: Texts & { items: WorkItem[]; count: number }) {
  const t = WORK[lang];
  return (
    <section id="featured" data-anchor aria-labelledby="work-title" className="relative z-10 bg-paper px-4 pb-16 pt-12 md:px-10 md:pb-24 md:pt-20">
      <div className="mx-auto max-w-[1520px]">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h2 id="work-title" className="wide text-[clamp(2.1rem,4.6vw,4.6rem)]">{t.title}</h2>
          <Link href={to(lang, "/work")} className="link inline-flex min-h-11 items-center text-lg">
            {t.all(count)}
          </Link>
        </div>
        <div className="mt-8 grid gap-5 md:mt-12">
          {items.map((item, i) => (
            <article
              key={item.slug}
              style={{ top: `calc(84px + ${i * 14}px)` }}
              className={`sticky grid overflow-hidden rounded-[24px] shadow-[0_-18px_50px_-30px_rgb(6_48_54/0.7)] md:rounded-[36px] lg:h-[min(640px,calc(100svh-130px))] lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] ${TINTS[i % TINTS.length]}`}
            >
              <div className="flex flex-col p-6 md:p-10 max-lg:order-2">
                <p className="text-ink/80" dir="auto">{item.kind}</p>
                <h3 className="wide mt-2 text-[clamp(1.8rem,3vw,3.2rem)]">
                  <bdi>{item.name}</bdi>
                </h3>
                <p className="mt-3 max-w-[36ch] leading-snug text-ink/85 md:text-lg" dir="auto">{item.summary}</p>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 lg:mt-auto">
                  <Link href={to(lang, `/projects/${item.slug}`)} className="btn btn-quiet">
                    {t.see}
                    <span className="sr-only">: {item.name}</span>
                  </Link>
                  {item.live && (
                    <a href={item.live} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center">
                      {t.open}
                      <span className="sr-only"> {item.name} {t.tab}</span>
                    </a>
                  )}
                </div>
              </div>
              <div className="relative max-lg:order-1 max-lg:aspect-[16/11]">
                <div className="absolute inset-y-[9%] end-0 start-[5%] overflow-hidden rounded-s-[14px] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] lg:start-0">
                  <Image src={item.image} alt={lang === "ar" ? `موقع ${item.name}` : `${item.name} website`} fill loading="lazy" sizes="(min-width: 1024px) 62vw, 92vw" className="object-cover object-left-top rtl:object-right-top" />
                </div>
                {item.mobileImage && (
                  <div className="absolute bottom-[-6%] end-[6%] aspect-[9/19] h-[82%] overflow-hidden rounded-[clamp(14px,2vw,30px)] border-[clamp(4px,0.5vw,8px)] border-[#07191e] shadow-[0_30px_50px_-18px_rgb(0_0_0/0.6)]">
                    <Image src={item.mobileImage} alt="" fill loading="lazy" sizes="(min-width: 1024px) 18vw, 30vw" className="object-cover object-top" />
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const REVIEWS = {
  en: { title: "Hear it from the neighbours", sample: "Sample windows. Real reviews come from the dashboard, and only those reach the live site." },
  ar: { title: "اسمع من الجيران", sample: "دي شبابيك فاضية. الآراء الحقيقية بتتكتب من الداشبورد، وهي بس اللي بتظهر على الموقع." },
};

/** Client reviews as lit windows in a building at night. */
export function Reviews({ lang, reviews, sample }: Texts & { reviews: Review[]; sample: boolean }) {
  if (!reviews.length) return null;
  const t = REVIEWS[lang];
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="relative z-10 overflow-hidden bg-[#0b2a30] px-5 py-16 text-[#f0f7f7] md:px-10 md:py-24">
      <div className="mx-auto max-w-[1520px]">
        <h2 id="reviews-title" className="wide text-[clamp(2.1rem,4.6vw,4.6rem)]">{t.title}</h2>
        {sample && <p className="mt-3 text-[#9fc6c8]">{t.sample}</p>}
        <ul className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-8 md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0">
          {reviews.slice(0, 6).map((r, i) => (
            <li key={i} className="relative w-[84vw] shrink-0 snap-center md:w-auto">
              <figure className="flex h-full min-h-[260px] flex-col justify-between rounded-t-[14px] border-[10px] border-b-0 border-[#174047] bg-[#ffe0a6] p-6 text-[#2a1b05] shadow-[0_0_70px_-6px_rgb(255_205_120/0.5)]">
                <blockquote className="text-xl leading-snug md:text-2xl" dir="auto">{r.quote}</blockquote>
                <figcaption className="mt-8">
                  <span className="semi-wide block text-lg" dir="auto">{r.name}</span>
                  <span className="text-[#5b430f]">
                    <bdi>{r.role}</bdi>
                    {r.role && (lang === "ar" ? "، " : ", ")}
                    <bdi>{r.project}</bdi>
                  </span>
                </figcaption>
              </figure>
              <span className="absolute -inset-x-2 bottom-[-14px] h-[14px] rounded-[3px] bg-[#2b626b]" aria-hidden />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
