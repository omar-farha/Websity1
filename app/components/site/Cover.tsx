type Props = { src: string; sizes: string; alt?: string; eager?: boolean; className?: string };

/** Our own pictures and dashboard uploads also come in a small copy. */
const smallOf = (src: string) =>
  /^\/projects\/screens\/[^/]+\.webp$/.test(src)
    ? src.replace("/screens/", "/screens/small/")
    : /\/project-images\/v2-[^/]+\.webp$/.test(src)
      ? src.replace(/\.webp$/, "-small.webp")
      : null;

/** A project's picture, as tall as a laptop's screen. */
export default function Cover({ src, sizes, alt = "", eager = false, className }: Props) {
  const small = smallOf(src);
  return (
    // Already small WebP files: nothing for the image optimizer to add.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      srcSet={small ? `${small} 600w, ${src} 1600w` : undefined}
      sizes={small ? sizes : undefined}
      alt={alt}
      width={1600}
      height={1000}
      fetchPriority={eager ? "high" : undefined}
      loading={eager ? "eager" : "lazy"}
      decoding={eager ? "sync" : "async"}
      draggable={false}
      className={className}
    />
  );
}
