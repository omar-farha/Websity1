import Link from "next/link";
import { ROLES_AR } from "@/app/lib/arabic";
import { lookOf } from "@/app/lib/looks";
import { to, type Lang } from "@/app/lib/lang";
import type { CaseStudy, Shot } from "@/app/lib/caseStudies";
import type { WorkItem } from "@/app/lib/portfolio";
import type { Project } from "@/app/lib/projects";
import { hasRealTestimonial } from "@/app/lib/projectDisplay";
import Cover from "@/app/components/site/Cover";
import Devices from "@/app/components/site/Devices";
import InView from "@/app/components/site/InView";
import { hostOf } from "@/app/lib/site";

const T = {
  en: {
    type: "Type", role: "Our role", year: "Year", stack: "Built with", back: "Back to all projects", visit: "Visit live website", tab: "(opens in a new tab)",
    cover: (name: string) => `${name} homepage`, about: "About this project", design: "Design", features: "What it does", screens: "Screens",
    want: "Want something made for you?", start: "Start your project", more: "More projects", previous: "Previous project", next: "Next project",
  },
  ar: {
    type: "النوع", role: "دورنا", year: "السنة", stack: "معمول بـ", back: "ارجع لكل المشاريع", visit: "ادخل الموقع", tab: "(بيفتح في صفحة جديدة)",
    cover: (name: string) => `الصفحة الرئيسية لموقع ${name}`, about: "عن المشروع", design: "التصميم", features: "بيعمل إيه", screens: "شاشات الموقع",
    want: "عايز حاجة معمولة ليك إنت؟", start: "ابدأ مشروعك", more: "مشاريع تانية", previous: "المشروع اللي قبله", next: "المشروع اللي بعده",
  },
};

function Notes({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <h2 className="semi-wide text-xl">{title}</h2>
      <ul className="mt-3">
        {items.map((item) => (
          <li key={item} className="border-t border-line py-3 leading-snug text-ink/80">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Gallery({ title, shots }: { title: string; shots: Shot[] }) {
  if (!shots.length) return null;
  const wide = shots.filter((shot) => shot.kind === "desktop");
  const tall = shots.filter((shot) => shot.kind === "mobile");
  return (
    <section aria-label={title} className="px-5 md:px-10">
      <div className="mx-auto max-w-[1200px]">
        <h2 className="wide text-[clamp(1.7rem,3.2vw,2.75rem)]">{title}</h2>
        {wide.length > 0 && (
          <div className="mt-7 grid gap-6 sm:grid-cols-2 md:gap-8">
            {wide.map((shot) => (
              <div key={shot.src} className={`slab relative aspect-[16/10] overflow-hidden bg-mist ${wide.length === 1 ? "sm:col-span-2 sm:mx-auto sm:w-full sm:max-w-[820px]" : ""}`}>
                <Cover src={shot.src} alt={shot.alt} sizes="(min-width: 640px) 580px, 92vw" className="h-full w-full object-cover object-top" />
              </div>
            ))}
          </div>
        )}
        {tall.length > 0 && (
          <div className="mt-8 flex flex-wrap justify-center gap-5 md:gap-8">
            {tall.map((shot) => (
              <div key={shot.src} className="slab relative aspect-[39/84] w-[calc(50%-0.625rem)] max-w-[230px] overflow-hidden bg-mist">
                <Cover src={shot.src} alt={shot.alt} sizes="230px" className="h-full w-full object-cover object-top" />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Neighbour({ lang, item, label, end = false }: { lang: Lang; item: WorkItem; label: string; end?: boolean }) {
  return (
    <InView className="group">
      <Link href={to(lang, `/projects/${item.slug}`)} className={`flex flex-col gap-5 ${end ? "sm:items-end sm:text-end" : ""}`}>
        <span className="slab block w-full px-[16%] py-[6%]" style={{ background: lookOf(item.slug).wall }}>
          <Devices laptop={item.image} phone={item.mobileImage} sizes="(min-width: 640px) 36vw, 76vw" />
        </span>
        <span>
          <span className="block text-smoke">{label}</span>
          <span className="wide mt-1 block text-[clamp(1.6rem,3.2vw,3rem)] transition-colors group-hover:text-deep group-data-[on=true]:text-deep"><bdi>{item.name}</bdi></span>
        </span>
      </Link>
    </InView>
  );
}

export default function CaseStudyView({
  lang,
  project,
  item,
  study,
  shots,
  previous,
  next,
}: {
  lang: Lang;
  project: Project;
  item: WorkItem;
  study?: CaseStudy;
  shots: Shot[];
  previous: WorkItem | null;
  next: WorkItem | null;
}) {
  const t = T[lang];
  const { testimonial } = project;
  const facts = [
    { label: t.type, value: item.kind },
    { label: t.role, value: (lang === "ar" && ROLES_AR[project.role]) || project.role },
    { label: t.year, value: String(project.year) },
    ...(project.stack.length ? [{ label: t.stack, value: project.stack.join(", ") }] : []),
  ];

  return (
    <article className="pt-24 md:pt-28">
      <header className="px-5 md:px-10">
        <div className="mx-auto max-w-[1200px]">
          <Link href={to(lang, "/work")} className="link inline-flex min-h-11 items-center text-ink/80">
            {t.back}
          </Link>
          <div className="mt-4 grid items-center gap-x-14 gap-y-9 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <h1 className="wide text-[clamp(2.25rem,4.8vw,4.5rem)] [overflow-wrap:anywhere]"><bdi>{item.name}</bdi></h1>
              <p className="mt-5 max-w-[40ch] text-lg leading-snug text-ink/85 md:text-xl" dir="auto">{item.summary}</p>
              {item.live && (
                <a href={item.live} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-7">
                  {t.visit}
                  <span className="sr-only"> {t.tab}</span>
                </a>
              )}
            </div>
            <div className="slab px-[7%] py-[8%]" style={{ background: lookOf(item.slug).wall }}>
              <span className="sr-only">{t.cover(item.name)}</span>
              <Devices laptop={item.image} phone={item.mobileImage} eager sizes="(min-width: 1024px) 540px, 80vw" />
            </div>
          </div>
        </div>
      </header>

      <section aria-label={t.about} className="px-5 py-14 md:px-10 md:py-20">
        <div className="mx-auto max-w-[1200px]">
          <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[1.7fr_1fr]">
            <p className="max-w-[62ch] whitespace-pre-line text-lg leading-relaxed text-ink/85 md:text-xl md:leading-relaxed" dir="auto">
              {item.description}
            </p>
            <dl className="self-start">
              {facts.map((fact) => (
                <div key={fact.label} className="flex justify-between gap-8 border-t border-line py-3 last:border-b">
                  <dt className="text-smoke">{fact.label}</dt>
                  <dd className="text-end"><bdi>{fact.value}</bdi></dd>
                </div>
              ))}
            </dl>
          </div>
          {(study?.design || study?.features) && (
            <div className="mt-16 grid gap-x-14 gap-y-10 md:mt-24 md:grid-cols-2">
              <Notes title={t.design} items={study.design} />
              <Notes title={t.features} items={study.features} />
            </div>
          )}
        </div>
      </section>

      <Gallery title={t.screens} shots={shots} />

      {hasRealTestimonial(testimonial) && (
        <figure className="px-5 pt-20 md:px-10 md:pt-32">
          <div className="mx-auto max-w-[1200px]">
            <blockquote className="semi-wide max-w-[30ch] text-[clamp(1.7rem,3.8vw,3.75rem)] leading-[1.12]">
              “{testimonial.quote}”
            </blockquote>
            <figcaption className="mt-7 text-ink/75">
              {testimonial.name}, {testimonial.role}
            </figcaption>
          </div>
        </figure>
      )}

      <section className="px-5 py-20 md:px-10 md:py-32">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-8">
          <h2 className="wide max-w-[18ch] text-[clamp(1.9rem,4.4vw,4.25rem)]">{t.want}</h2>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link href={to(lang, "/#contact")} className="btn btn-primary">
              {t.start}
            </Link>
            {item.live && (
              <a href={item.live} target="_blank" rel="noopener noreferrer" dir="ltr" className="link inline-flex min-h-11 items-center break-all">
                {hostOf(item.live)}
              </a>
            )}
          </div>
        </div>
      </section>

      {previous && next && (
        <nav aria-label={t.more} className="px-5 pb-24 md:px-10 md:pb-32">
          <div className="mx-auto grid max-w-[1200px] gap-x-8 gap-y-12 sm:grid-cols-2">
            <Neighbour lang={lang} item={previous} label={t.previous} />
            <Neighbour lang={lang} item={next} label={t.next} end />
          </div>
        </nav>
      )}
    </article>
  );
}
