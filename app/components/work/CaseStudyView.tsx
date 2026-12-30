import Image from "next/image";
import Link from "next/link";
import type { CaseStudy, Shot } from "@/app/lib/caseStudies";
import type { WorkItem } from "@/app/lib/portfolio";
import type { Project } from "@/app/lib/projects";
import { hasRealTestimonial } from "@/app/lib/projectDisplay";
import HomeLink from "@/app/components/site/HomeLink";
import InView from "@/app/components/site/InView";
import { hostOf } from "@/app/lib/site";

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

/** A phone beside the first desktop view, then the rest at full width. */
function Gallery({ shots }: { shots: Shot[] }) {
  if (!shots.length) return null;
  const mobile = shots.find((s) => s.kind === "mobile");
  const [first, ...rest] = shots.filter((s) => s.kind === "desktop");
  return (
    <section aria-label="Screens" className="px-5 md:px-10">
      <div className="mx-auto grid max-w-[1520px] gap-6 md:gap-10">
        <div className="cut cut-lg grid items-center gap-10 bg-mist px-6 py-12 md:grid-cols-12 md:px-[6%] md:py-[6%]">
          {first && (
            <div className={`relative aspect-[16/10] overflow-hidden ${mobile ? "md:col-span-8" : "md:col-span-12"}`}>
              <Image src={first.src} alt={first.alt} fill sizes="(min-width: 768px) 60vw, 100vw" className="object-cover object-top" />
            </div>
          )}
          {mobile && (
            <div
              className={`relative mx-auto aspect-[39/84] w-full max-w-[270px] overflow-hidden rounded-[26px] border-[6px] border-[#16252b] ${
                first ? "md:col-span-4" : "md:col-span-12"
              }`}
            >
              <Image src={mobile.src} alt={mobile.alt} fill sizes="270px" className="object-cover object-top" />
            </div>
          )}
        </div>
        {rest.map((shot) => (
          <div key={shot.src} className="cut cut-lg relative aspect-[16/10] overflow-hidden bg-mist">
            <Image src={shot.src} alt={shot.alt} fill sizes="(min-width: 1600px) 1520px, 100vw" className="object-cover object-top" />
          </div>
        ))}
      </div>
    </section>
  );
}

function Neighbour({ item, label, end = false }: { item: WorkItem; label: string; end?: boolean }) {
  return (
    <InView className="group">
      <Link href={`/projects/${item.slug}`} className={`flex flex-col gap-5 ${end ? "sm:items-end sm:text-right" : ""}`}>
        <span className="cut cut-lg relative block aspect-[2.1] w-full overflow-hidden bg-mist">
          <Image
            src={item.image}
            alt=""
            fill
            sizes="(min-width: 640px) 48vw, 100vw"
            className="object-cover object-top opacity-70 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100 group-focus-within:opacity-100 group-data-[on=true]:scale-[1.03] group-data-[on=true]:opacity-100"
          />
        </span>
        <span>
          <span className="block text-smoke">{label}</span>
          <span className="wide mt-1 block text-[clamp(1.6rem,3.2vw,3rem)] transition-colors group-hover:text-deep group-data-[on=true]:text-deep">{item.name}</span>
        </span>
      </Link>
    </InView>
  );
}

export default function CaseStudyView({
  project,
  item,
  study,
  shots,
  previous,
  next,
}: {
  project: Project;
  item: WorkItem;
  study?: CaseStudy;
  shots: Shot[];
  previous: WorkItem | null;
  next: WorkItem | null;
}) {
  const { testimonial } = project;
  const facts = [
    { label: "Type", value: item.kind },
    { label: "Our role", value: project.role },
    { label: "Year", value: String(project.year) },
    ...(project.stack.length ? [{ label: "Built with", value: project.stack.join(", ") }] : []),
  ];

  return (
    <article className="pt-24 md:pt-28">
      <header className="px-5 md:px-10">
        <div className="mx-auto max-w-[1520px]">
          <Link href="/work" className="link inline-flex min-h-11 items-center text-ink/80">
            Back to all projects
          </Link>
          <div className="mt-6 grid items-end gap-x-14 gap-y-7 lg:grid-cols-[1.7fr_1fr]">
            <h1 className="wide text-[clamp(2.5rem,7.4vw,7.75rem)] [overflow-wrap:anywhere]">{item.name}</h1>
            <div>
              <p className="max-w-[40ch] text-lg leading-snug text-ink/85 md:text-xl">{item.summary}</p>
              {item.live && (
                <a href={item.live} target="_blank" rel="noopener noreferrer" className="btn btn-primary cut mt-6">
                  Visit live website
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="mt-10 px-5 md:mt-14 md:px-10">
        <div className="doorway cut cut-lg mx-auto max-w-[1520px]">
          <div className="relative aspect-[1.9] overflow-hidden bg-mist">
            <Image
              src={item.image}
              alt={`${item.name} homepage`}
              fill
              priority
              sizes="(min-width: 1600px) 1520px, 100vw"
              className="object-cover object-top"
            />
          </div>
        </div>
      </div>

      <section aria-label="About this project" className="px-5 py-16 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1520px]">
          <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[1.7fr_1fr]">
            <p className="max-w-[62ch] whitespace-pre-line text-xl leading-relaxed text-ink/85 md:text-2xl md:leading-relaxed">
              {project.description}
            </p>
            <dl className="self-start">
              {facts.map((fact) => (
                <div key={fact.label} className="flex justify-between gap-8 border-t border-line py-3 last:border-b">
                  <dt className="text-smoke">{fact.label}</dt>
                  <dd className="text-right">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          {(study?.design || study?.features) && (
            <div className="mt-16 grid gap-x-14 gap-y-10 md:mt-24 md:grid-cols-2">
              <Notes title="Design" items={study.design} />
              <Notes title="What it does" items={study.features} />
            </div>
          )}
        </div>
      </section>

      <Gallery shots={shots} />

      {hasRealTestimonial(testimonial) && (
        <figure className="px-5 pt-20 md:px-10 md:pt-32">
          <div className="mx-auto max-w-[1520px]">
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
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-8">
          <h2 className="wide max-w-[18ch] text-[clamp(1.9rem,4.4vw,4.25rem)]">Want something made for you?</h2>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
            <HomeLink href="/#contact" className="btn btn-primary cut">
              Start your project
            </HomeLink>
            {item.live && (
              <a href={item.live} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center break-all">
                {hostOf(item.live)}
              </a>
            )}
          </div>
        </div>
      </section>

      {previous && next && (
        <nav aria-label="More projects" className="px-5 pb-24 md:px-10 md:pb-32">
          <div className="mx-auto grid max-w-[1520px] gap-x-8 gap-y-12 sm:grid-cols-2">
            <Neighbour item={previous} label="Previous project" />
            <Neighbour item={next} label="Next project" end />
          </div>
        </nav>
      )}
    </article>
  );
}
