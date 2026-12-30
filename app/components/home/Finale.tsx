import ScenePoster from "./ScenePoster";

/** The last doorway in the hall is empty. The canvas behind shows it in 3D;
 * the still stands in when there is no canvas. */
export default function Finale({ black = false }: { black?: boolean }) {
  return (
    <section id="start" data-stage data-chapter={6} data-anchor className="finale relative h-[130svh]">
      <div className="finale-still absolute inset-0 hidden">
        <ScenePoster name={black ? "black-door" : "door"} />
      </div>
      <div className="sticky top-0 flex h-svh min-h-[520px] flex-col items-center justify-center px-5 text-center">
        <h2 className="wide max-w-[13ch] text-[clamp(2.4rem,7vw,7.75rem)] uppercase [text-shadow:0_2px_40px_color-mix(in_srgb,var(--color-paper)_70%,transparent)]">
          Your next big idea starts here.
        </h2>
        <p className="mt-6 text-lg text-ink md:text-xl [text-shadow:0_1px_16px_color-mix(in_srgb,var(--color-paper)_90%,transparent)]">
          Let&apos;s create something extraordinary together.
        </p>
        <a href="#contact" className={`btn ${black ? "btn-primary" : "btn-quiet"} cut mt-8`}>
          Start your project
        </a>
      </div>
    </section>
  );
}
