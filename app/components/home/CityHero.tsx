/** The opening of the model-city design: words on paper, the city beside them. */
export default function CityHero() {
  return (
    <section id="top" data-stage data-chapter={0} className="relative h-svh min-h-[560px]">
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(to_bottom,var(--color-paper)_30%,color-mix(in_srgb,var(--color-paper)_75%,transparent)_46%,transparent_60%,transparent_80%,color-mix(in_srgb,var(--color-paper)_85%,transparent))] lg:bg-[linear-gradient(100deg,var(--color-paper)_22%,color-mix(in_srgb,var(--color-paper)_80%,transparent)_40%,transparent_60%)]"
      />
      <div className="relative mx-auto flex h-full max-w-[1600px] flex-col justify-between px-5 pb-6 pt-24 md:px-10 md:pb-10 lg:justify-center lg:pt-[72px]">
        <div className="lg:max-w-[52%]">
          <h1 className="wide text-[clamp(2rem,8.6vw,3.2rem)] !leading-[1.02] lg:text-[clamp(2.75rem,4.7vw,5.4rem)]">
            <span className="rise">
              <span>We don&apos;t just build websites.</span>
            </span>{" "}
            <span className="rise">
              <span style={{ animationDelay: "0.12s" }}>We build digital experiences.</span>
            </span>
          </h1>
          <p className="mt-5 max-w-[40ch] text-lg leading-snug text-ink/80 md:text-xl lg:mt-8">
            We turn ambitious ideas into extraordinary digital experiences: websites, online stores and custom
            platforms, designed and built by one studio.
          </p>
        </div>
        <div className="lg:mt-10">
          <div className="flex flex-wrap items-center gap-3">
            <a href="#featured" className="btn btn-primary cut whitespace-nowrap max-sm:flex-1 max-sm:!px-3">
              Explore our work
            </a>
            <a href="#contact" className="btn btn-quiet cut whitespace-nowrap max-sm:flex-1 max-sm:!px-3">
              Start a project
            </a>
          </div>
          <a href="#all-work" className="link mt-3 inline-flex min-h-11 items-center text-ink/75 lg:mt-5">
            Skip intro
          </a>
        </div>
      </div>
    </section>
  );
}
