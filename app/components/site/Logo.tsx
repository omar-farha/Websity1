import Image from "next/image";
import logo from "@/app/assets/images/weblogo-mark.webp";

/** The Websity mark cropped out of the full logo (whose grey wordmark
 * disappears on the dark site), next to a wordmark set in the site face. */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative block h-9 w-9 overflow-hidden rounded-full">
        <Image
          src={logo}
          alt=""
          fill
          sizes="36px"
          priority
          className="object-cover object-left scale-[1.12]"
        />
      </span>
      <span className="semi-wide text-lg font-semibold tracking-tight">Websity</span>
    </span>
  );
}
