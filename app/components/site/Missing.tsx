import Link from "next/link";
import { to, type Lang } from "@/app/lib/lang";

const T = {
  en: {
    title: "Nothing at this address.",
    text: "The page may have moved, or the address has a typo. Everything we've built is still one click away.",
    all: "See all projects",
    home: "Go to the homepage",
  },
  ar: {
    title: "مفيش حاجة في العنوان ده.",
    text: "ممكن الصفحة اتنقلت، أو العنوان مكتوب غلط. شغلنا كله لسه على بعد دوسة.",
    all: "شوف كل المشاريع",
    home: "ارجع للرئيسية",
  },
};

export default function Missing({ lang }: { lang: Lang }) {
  const t = T[lang];
  return (
    <section className="flex min-h-[88svh] flex-col justify-center px-5 py-32 md:px-10">
      <div className="mx-auto w-full max-w-[1520px]">
        <h1 className="shout max-w-[14ch] text-[clamp(2.75rem,8vw,8rem)]">{t.title}</h1>
        <p className="mt-6 max-w-[44ch] text-lg text-ink/80">{t.text}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={to(lang, "/work")} className="btn btn-primary">
            {t.all}
          </Link>
          <Link href={to(lang, "/")} className="btn btn-quiet">
            {t.home}
          </Link>
        </div>
      </div>
    </section>
  );
}
