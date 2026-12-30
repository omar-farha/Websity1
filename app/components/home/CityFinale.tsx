import ScenePoster from "./ScenePoster";

/** The last plot in the city is empty; the building drawn on it is theirs. */
export default function CityFinale() {
  return (
    <section id="start" data-stage data-chapter={6} data-anchor className="finale relative h-[130svh]">
      <div className="finale-still absolute inset-0 hidden">
        <ScenePoster name="city-plot" />
      </div>
      <div className="sticky top-0 h-svh min-h-[520px]">
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(to_bottom,var(--color-paper)_24%,color-mix(in_srgb,var(--color-paper)_70%,transparent)_40%,transparent_56%)]"
        />
        <div className="relative mx-auto flex h-full max-w-[1600px] flex-col items-center px-5 pt-[13svh] text-center">
          <h2 className="wide max-w-[18ch] text-[clamp(2.2rem,5.4vw,6rem)]">Your next big idea starts here.</h2>
          <p className="mt-4 text-lg text-ink/80 md:text-xl">Let&apos;s create something extraordinary together.</p>
          <a href="#contact" className="btn btn-primary cut mt-6">
            Start your project
          </a>
        </div>
      </div>
    </section>
  );
}
