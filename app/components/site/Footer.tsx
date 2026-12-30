import { INSTAGRAM_URL, LINKEDIN_URL, WHATSAPP_URL } from "@/app/lib/site";
import HomeLink from "./HomeLink";
import Logo from "./Logo";

const PAGES = [
  { label: "All projects", href: "/work" },
  { label: "Studio", href: "/#studio" },
  { label: "Services", href: "/#services" },
  { label: "Contact", href: "/#contact" },
];

const ELSEWHERE = [
  { label: "WhatsApp", href: WHATSAPP_URL },
  { label: "Instagram", href: INSTAGRAM_URL },
  { label: "LinkedIn", href: LINKEDIN_URL },
];

const linkClass = "inline-flex min-h-11 items-center text-ink/75 transition-colors hover:text-deep";

export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-line bg-paper px-5 md:px-10">
      <div className="mx-auto max-w-[1520px]">
        <div className="flex flex-col gap-8 py-10 md:flex-row md:items-center md:justify-between">
          <Logo />
          <nav aria-label="Footer" className="flex flex-col gap-x-12 gap-y-2 md:flex-row">
            <ul className="flex flex-wrap gap-x-7">
              {PAGES.map((page) => (
                <li key={page.label}>
                  <HomeLink href={page.href} className={linkClass}>
                    {page.label}
                  </HomeLink>
                </li>
              ))}
            </ul>
            <ul className="flex flex-wrap gap-x-7">
              {ELSEWHERE.map((link) => (
                <li key={link.label}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 pb-8 text-sm text-smoke">
          <p>© {new Date().getFullYear()} Websity</p>
          <p dir="ltr">
            Made by{" "}
            <a
              href="https://www.instagram.com/websity.eg/"
              target="_blank"
              rel="noopener noreferrer"
              className="link inline-flex min-h-11 items-center text-ink/80"
            >
              Websity
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
