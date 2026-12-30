/** A still of the 3D hall. It paints first, and stays when 3D can't run. */
export default function ScenePoster({ name, priority = false }: { name: "hero" | "door" | "city" | "city-plot" | "black-hero" | "black-door"; priority?: boolean }) {
  const file = name.startsWith("black-") ? name : `white-${name}`;
  return (
    <picture>
      <source media="(max-aspect-ratio: 17/20)" srcSet={`/scene/${file}-tall.webp`} />
      {/* A plain img: art-directed by screen shape and already compressed. */}
      <img
        src={`/scene/${file}-wide.webp`}
        alt=""
        fetchPriority={priority ? "high" : undefined}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
    </picture>
  );
}
