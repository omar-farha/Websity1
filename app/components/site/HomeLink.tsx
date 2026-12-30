"use client";

import Link from "next/link";
import { useHome, within } from "@/app/lib/look";

/** A link to the homepage or a section of it, in the design being viewed. */
export default function HomeLink({ href, ...rest }: React.ComponentProps<typeof Link> & { href: string }) {
  return <Link href={within(useHome(), href)} {...rest} />;
}
