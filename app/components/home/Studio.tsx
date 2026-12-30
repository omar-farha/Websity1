import Image from "next/image";
import type { WorkItem } from "@/app/lib/portfolio";
import InView from "@/app/components/site/InView";
import { hostOf } from "@/app/lib/site";

const POINTS = [
  {
    title: "Who we are",
    text: "An independent digital studio for website design, development, e-commerce and custom digital experiences.",
  },
  {
    title: "What we believe",
    text: "A website should feel like the business it belongs to. No two of ours look alike.",
  },
  {
    title: "What's different",
    text: "One studio handles both the design and the code, so what you approve is what goes live.",
  },
  {
    title: "How we work",
    text: "You get a clear timeline before we start, updates while we build, and support after launch.",
  },
];

const STEPS = [
  { title: "Discover", text: "Understand the vision." },
  { title: "Design", text: "Create a distinctive experience." },
  { title: "Build", text: "Turn ideas into reality." },
  { title: "Launch", text: "Make it live." },
];

/** One doorway, four times: marked out, drawn, half built, open. */
function Stage({ step, project }: { step: number; project: WorkItem }) {
  return (
    <div className={`relative aspect-[4/3] ${step === 3 ? "doorway cut" : ""}`} aria-hidden>
      {step < 3 && (
        <span
          className={`cut absolute inset-0 ${step === 0 ? "bg-transparent" : "bg-mist"}`}
          style={step === 0 ? { clipPath: "none", border: "1px dashed #7fb5b8" } : undefined}
        />
      )}
      {step === 0 &&
        ["left-0 top-0", "right-0 top-0", "bottom-0 left-0", "bottom-0 right-0"].map((at) => (
          <span key={at} className={`absolute m-[-4px] h-[9px] w-[9px] bg-teal ${at}`} />
        ))}
      {step === 0 && (
        <svg viewBox="0 0 160 120" fill="none" stroke="#0fc6c5" strokeLinecap="round" className="absolute inset-0 h-full w-full">
          <path d="M28 74c10-34 40-42 50-22s-20 34-24 18 26-38 56-26" strokeWidth="1.4" />
          <path d="m101 39 10 5-7 9" strokeWidth="1.4" />
          <path d="M44 96h36M44 103h22" strokeWidth="1" opacity="0.5" />
        </svg>
      )}
      {(step === 1 || step === 2) && (
        <span className="absolute inset-0 p-[7%]">
          <span className="grid h-full grid-cols-2 grid-rows-[8%_1fr_22%] gap-[6%]">
            <span className="col-span-2 border border-teal/60" />
            <span className="flex flex-col justify-center gap-[9%]">
              <span className="h-[16%] w-full bg-teal/50" />
              <span className="h-[16%] w-2/3 bg-teal/50" />
              <span className="mt-[4%] h-[14%] w-1/3 border border-teal/70" />
            </span>
            <span className="border border-teal/60 bg-[linear-gradient(to_top_right,transparent_calc(50%-0.5px),#0fc6c580_calc(50%-0.5px),#0fc6c580_calc(50%+0.5px),transparent_calc(50%+0.5px))]" />
            <span className="col-span-2 grid grid-cols-3 gap-[4%]">
              <span className="border border-teal/60" />
              <span className="border border-teal/60" />
              <span className="border border-teal/60" />
            </span>
          </span>
        </span>
      )}
      {step >= 2 && (
        <span
          className={step === 2 ? "absolute inset-0" : "relative block h-full"}
          style={step === 2 ? { clipPath: "polygon(0 0, 62% 0, 38% 100%, 0 100%)" } : undefined}
        >
          <Image src={project.image} alt="" fill sizes="(min-width: 1024px) 24vw, (min-width: 640px) 45vw, 90vw" className="object-cover object-top" />
        </span>
      )}
    </div>
  );
}

export default function Studio({ items, showcase }: { items: WorkItem[]; showcase: WorkItem }) {
  const live = items.filter((item) => item.live).length;
  return (
    <>
      <section id="studio" data-anchor className="relative z-10 bg-paper px-5 pb-16 pt-20 md:px-10 md:pb-24 md:pt-32">
        <div className="mx-auto max-w-[1520px]">
          <h2 className="semi-wide max-w-[24ch] text-[clamp(1.9rem,4.5vw,4.6rem)] leading-[1.06]">
            We bring ambitious ideas to life through design, technology, and experiences that matter.
          </h2>
          <div className="mt-14 grid gap-x-20 gap-y-12 md:mt-20 lg:grid-cols-[1fr_1.6fr]">
            <p className="max-w-[34ch] self-start text-xl leading-snug text-ink/80">
              {items.length} projects in our portfolio. {live} of them are live, so you can open them and judge for
              yourself.
            </p>
            <dl className="grid gap-x-14 gap-y-10 sm:grid-cols-2">
              {POINTS.map((point) => (
                <div key={point.title}>
                  <dt className="semi-wide text-xl">{point.title}</dt>
                  <dd className="mt-2 max-w-[40ch] leading-relaxed text-ink/70">{point.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="process" data-anchor className="relative z-10 bg-paper px-5 pb-24 pt-8 md:px-10 md:pb-36">
        <div className="mx-auto max-w-[1520px]">
          <h2 className="wide text-[clamp(2.25rem,5vw,5.25rem)]">How a site gets built</h2>
          <ol className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 md:mt-14 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <InView as="li" once key={step.title} className="light-up">
                <Stage step={i} project={showcase} />
                <h3 className="semi-wide mt-6 text-2xl">{step.title}</h3>
                <p className="mt-1 text-ink/70">{step.text}</p>
                {i === 3 && showcase.live && (
                  <a
                    href={showcase.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link inline-flex min-h-11 items-center break-all text-ink/80"
                  >
                    {hostOf(showcase.live)}
                  </a>
                )}
              </InView>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
