import Image from "next/image";
import { CLIENTS } from "@/app/lib/clients";

/** The logos of real clients, passing by like shop signs. */
export default function ClientSigns({ className = "" }: { className?: string }) {
  return (
    <div dir="ltr" className={`overflow-hidden ${className}`}>
      <ul className="signs flex w-max gap-4 pr-4 md:gap-6 md:pr-6">
        {[...CLIENTS, ...CLIENTS].map((client, i) => (
          <li key={i} aria-hidden={i >= CLIENTS.length || undefined} className="shrink-0 overflow-hidden rounded-2xl shadow-[0_10px_24px_-14px_rgb(6_48_54/0.6)]">
            <Image src={`/logos/${client.file}.webp`} alt={i < CLIENTS.length ? client.name : ""} width={360} height={180} loading="lazy" className="h-[76px] w-[152px] md:h-[100px] md:w-[200px]" />
          </li>
        ))}
      </ul>
    </div>
  );
}
