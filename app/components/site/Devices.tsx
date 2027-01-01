import Cover from "./Cover";

type Props = { laptop: string; phone?: string | null; sizes: string; eager?: boolean; className?: string; children?: React.ReactNode };

/** A project on the screens people see it on: a laptop, and a phone when there
 * is a picture for one. Everything scales with the width it is given. */
export default function Devices({ laptop, phone, sizes, eager, className = "", children }: Props) {
  return (
    <span className={`devices ${className}`}>
      <span className="devices-set">
        <span className="laptop">
          <span className="laptop-screen">
            <Cover src={laptop} eager={eager} sizes={sizes} className="absolute inset-0 h-full w-full object-cover object-top" />
            {children}
          </span>
          <span className="laptop-base" />
        </span>
        {phone && (
          <span className="phone">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={phone} alt="" width={440} height={952} loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover object-top" />
          </span>
        )}
      </span>
    </span>
  );
}
