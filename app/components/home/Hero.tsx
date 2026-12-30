export default function Hero() {
  return (
    <section id="top" data-stage data-chapter={0} className="relative h-svh min-h-[560px]">
      <div
        className="absolute inset-0 bg-[linear-gradient(to_top,transparent,color-mix(in_srgb,var(--color-paper)_72%,transparent)_28%,color-mix(in_srgb,var(--color-paper)_45%,transparent)_55%,transparent_85%)]"
        aria-hidden
      />
      <div className="relative mx-auto flex h-full max-w-[1600px] flex-col justify-end px-5 pb-8 md:px-10 md:pb-10">
        <h1 className="wide text-[clamp(2.05rem,9.2vw,3.4rem)] uppercase lg:text-[clamp(2.75rem,4.45vw,5.1rem)]">
          <span className="rise">
            <span>We don&apos;t just build websites.</span>
          </span>{" "}
          <span className="rise">
            <span style={{ animationDelay: "0.12s" }}>We build digital experiences.</span>
          </span>
        </h1>

        <div className="mt-6 flex flex-col gap-7 md:mt-8 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-[46ch] text-lg leading-snug text-ink/85 md:text-xl">
            We turn ambitious ideas into extraordinary digital experiences: websites, online stores and custom
            platforms, designed and built by one studio.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a href="#featured" className="btn btn-primary cut whitespace-nowrap max-sm:flex-1 max-sm:!px-3">
              Explore our work
            </a>
            <a href="#contact" className="btn btn-quiet cut whitespace-nowrap max-sm:flex-1 max-sm:!px-3">
              Start a project
            </a>
          </div>
        </div>

        <div className="mt-7 flex items-center justify-between text-ink/75">
          <span className="flex items-center gap-3" aria-hidden>
            <span className="relative block h-8 w-px overflow-hidden bg-ink/25">
              <span className="scroll-hint absolute inset-x-0 top-0 h-1/2 bg-cyan" />
            </span>
            Scroll to walk in
          </span>
          <a href="#all-work" className="link inline-flex min-h-11 items-center">
            Skip intro
          </a>
        </div>
      </div>
    </section>
  );
}
