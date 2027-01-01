import { INSTAGRAM_URL, LINKEDIN_URL, whatsapp } from "@/app/lib/site";
import { to, type Lang } from "@/app/lib/lang";
import Coins from "./Coins";
import Link from "next/link";
import Logo from "./Logo";

const PAGES = [
  { en: "All projects", ar: "كل المشاريع", href: "/work" },
  { en: "How we work", ar: "بنشتغل إزاي", href: "/#studio" },
  { en: "Contact", ar: "كلمنا", href: "/#contact" },
];

const ELSEWHERE = [
  { en: "WhatsApp", ar: "واتساب", href: whatsapp },
  { en: "Instagram", ar: "إنستجرام", href: () => INSTAGRAM_URL },
  { en: "LinkedIn", ar: "لينكدإن", href: () => LINKEDIN_URL },
];

const linkClass = "inline-flex min-h-11 items-center text-white/85 transition-colors hover:text-teal";

export default function Footer({ lang }: { lang: Lang }) {
  return (
    <footer className="sheet-ink relative z-10 px-5 md:px-10">
      {/* The name in big letters, for the falling logos to land on. */}
      <div dir="ltr" aria-hidden className="footer-name relative -mx-5 overflow-hidden md:-mx-10">
        <Coins count={[9, 16]} skins={[0, 3, 2]} />
        <p className="shout">{[..."WEBSITY"].map((letter, i) => <span key={i} data-hit="rest" className="inline-block">{letter}</span>)}</p>
      </div>
      <div className="mx-auto max-w-[1520px]">
        <div className="flex flex-col gap-8 py-10 md:flex-row md:items-center md:justify-between">
          <Logo />
          <nav aria-label={lang === "ar" ? "آخر الصفحة" : "Footer"} className="flex flex-col gap-x-12 gap-y-2 md:flex-row">
            <ul className="flex flex-wrap gap-x-7">
              {PAGES.map((page) => (
                <li key={page.href}>
                  <Link href={to(lang, page.href)} className={linkClass}>
                    {page[lang]}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="flex flex-wrap gap-x-7">
              {ELSEWHERE.map((link) => (
                <li key={link.en}>
                  <a href={link.href(lang)} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {link[lang]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 pb-8 text-sm text-white/70">
          <p dir="ltr">© {new Date().getFullYear()} Websity</p>
          <p dir="ltr">
            Made by{" "}
            <a
              href="https://www.instagram.com/websity.eg/"
              target="_blank"
              rel="noopener noreferrer"
              className="link inline-flex min-h-11 items-center text-white hover:!text-teal"
            >
              Websity
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
