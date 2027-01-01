"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Cover from "@/app/components/site/Cover";
import type { Lang } from "@/app/lib/lang";

export type Face = { slug: string; name: string; image: string };

const T = {
  en: {
    title: ["AI made us faster.", "It didn’t make us you."],
    text: "AI gives us more possibilities. But understanding your brand, your vision, and what makes you different? That’s where we come in.",
    must: "In a world full of templates, being different is a must.",
    close: "We don’t build websites from templates. We build digital experiences from identities.",
    doubt: "Don’t believe us? See for yourself.",
    rub: "Rub the template out",
    wipe: "Wipe it all",
    again: "Another brand",
    start: "Build mine",
    site: (name: string) => `The website we designed for ${name}`,
    welcome: (name: string) => `Welcome to ${name}`,
    line: "Quality solutions for all your needs",
  },
  ar: {
    title: ["الـ AI خلّانا أسرع.", "بس ماخلّاناش إنت."],
    text: "الـ AI بيفتح لنا احتمالات أكتر. بس إننا نفهم البراند بتاعك، ورؤيتك، وإيه اللي بيميّزك؟ ده شغلنا إحنا.",
    must: "في عالم مليان قوالب، لازم تبقى مختلف.",
    close: "إحنا مش بنبني مواقع من قوالب. إحنا بنبني شخصيتك.",
    doubt: "مش مصدّق؟ شوف بنفسك.",
    rub: "امسح القالب",
    wipe: "امسحه كله",
    again: "براند تاني",
    start: "ابنيلي موقعي",
    site: (name: string) => `الموقع اللي صممناه لـ ${name}`,
    welcome: (name: string) => `أهلًا بيكم في ${name}`,
    line: "حلول متكاملة لكل احتياجاتكم",
  },
};

/** The same grey template lies over every brand; rubbing it out shows what we made instead. */
export default function NotTemplates({ lang, faces }: { lang: Lang; faces: Face[] }) {
  const t = T[lang];
  const pad = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLCanvasElement>(null);
  const eraser = useRef<HTMLSpanElement>(null);
  const last = useRef<[number, number] | null>(null);
  const touched = useRef(false);
  const raf = useRef(0);
  const [at, setAt] = useState(0);
  const face = faces[at];

  const draw = useCallback(() => {
    const cv = sheet.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    const w = (cv.width = cv.clientWidth);
    const h = (cv.height = cv.clientHeight);
    cv.style.transition = "none";
    cv.style.opacity = "1";
    const rtl = lang === "ar";
    const box = (x: number, y: number, a: number, b: number, colour: string) => {
      g.fillStyle = colour;
      g.fillRect((rtl ? 1 - x - a : x) * w, y * h, a * w, b * h);
    };
    box(0, 0, 1, 1, "#ffffff");
    box(0, 0.13, 1, 0.5, "#e9ecee");
    for (const x of [0.72, 0.8, 0.88]) box(x, 0.06, 0.055, 0.016, "#c9cfd2");
    g.direction = rtl ? "rtl" : "ltr";
    g.fillStyle = "#4d5357";
    g.textAlign = rtl ? "right" : "left";
    g.font = `bold ${w * 0.02 + 6}px Arial`;
    g.fillText(face.name, w * (rtl ? 0.96 : 0.04), h * 0.09);
    g.textAlign = "center";
    g.font = `bold ${w * 0.04 + 6}px Arial`;
    g.fillText(t.welcome(face.name), w / 2, h * 0.34, w * 0.9);
    g.font = `${w * 0.014 + 7}px Arial`;
    g.fillText(t.line, w / 2, h * 0.44);
    box(0.43, 0.5, 0.14, 0.08, "#8b9499");
    for (const x of [0.04, 0.36, 0.68]) {
      box(x, 0.7, 0.28, 0.17, "#cfd5d8");
      box(x, 0.9, 0.2, 0.022, "#dfe3e5");
    }
  }, [face, lang, t]);

  const rub = useCallback((x: number, y: number) => {
    const cv = sheet.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    g.globalCompositeOperation = "destination-out";
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = Math.max(60, cv.width * 0.11);
    g.beginPath();
    g.moveTo(...(last.current ?? [x, y]));
    g.lineTo(x, y);
    g.stroke();
    last.current = [x, y];
    if (eraser.current) eraser.current.style.transform = `translate(${x}px, ${y}px)`;
  }, []);

  // one wipe on arrival, and for every new brand, shows what the eraser does
  useEffect(() => {
    const el = pad.current;
    if (!el) return;
    touched.current = false;
    last.current = null;
    let width = 0;
    const size = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      draw();
      if (eraser.current) eraser.current.style.transform = `translate(${width * 0.12}px, ${el.clientHeight * 0.5}px)`;
    });
    size.observe(el);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        const begin = performance.now() + 250;
        const wipe = (now: number) => {
          if (touched.current) return;
          const p = Math.max(0, Math.min(1, (now - begin) / 1300));
          rub(el.clientWidth * (0.08 + 0.6 * p), el.clientHeight * (0.48 + 0.3 * Math.sin(p * 10)));
          if (p < 1) raf.current = requestAnimationFrame(wipe);
          else last.current = null;
        };
        if (!calm) raf.current = requestAnimationFrame(wipe);
      },
      { threshold: 0.5 }
    );
    seen.observe(el);
    return () => {
      size.disconnect();
      seen.disconnect();
      cancelAnimationFrame(raf.current);
    };
  }, [draw, rub]);

  const onMove = (e: React.PointerEvent) => {
    const box = pad.current!.getBoundingClientRect();
    if (!touched.current) last.current = null;
    touched.current = true;
    rub(e.clientX - box.left, e.clientY - box.top);
  };
  const lift = () => (last.current = null);

  return (
    <section id="difference" data-anchor aria-labelledby="difference-title" className="sheet-ink px-4 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-[1500px]">
        <div className="grid gap-6 md:gap-8">
          <h2 id="difference-title" className="shout text-[clamp(2.3rem,6vw,6rem)]">
            {t.title.map((line, i) => (
              <span key={line} className={`block ${i ? "text-teal" : ""}`}>{line} </span>
            ))}
          </h2>
          <p className="max-w-[46ch] text-lg font-medium leading-snug text-white/90 md:text-xl">{t.text}</p>
        </div>

        <div className="mt-12 flex flex-wrap items-end justify-between gap-4 md:mt-16">
          <p className="wide max-w-[24ch] text-2xl md:text-4xl">{t.must}</p>
          <p className="sticker">{t.rub}</p>
        </div>
        <div ref={pad} className="rub-pad mt-6" onPointerDown={onMove} onPointerMove={onMove} onPointerLeave={lift} onPointerUp={lift} onPointerCancel={lift}>
          <span className="rub-under">
            <span className="sr-only">{t.site(face.name)}</span>
            <Cover src={face.image} sizes="(min-width: 1500px) 1500px, 94vw" className="h-full w-full object-cover object-top" />
            <canvas ref={sheet} aria-hidden />
          </span>
          <span ref={eraser} aria-hidden className="rub-eraser">
            <svg viewBox="0 0 150 96" stroke="#07191e" strokeWidth="5" strokeLinejoin="round">
              <path d="M22 62 74 12q6-6 15-6h42q12 0 12 11v20q0 6-5 11L88 88q-4 4-11 4H30q-12 0-12-11v-9q0-6 4-10Z" fill="#fff" />
              <path d="M50 35 74 12q6-6 15-6h42q12 0 12 11v20q0 6-5 11l-26 23V50q0-13-13-13Z" fill="#0fc6c5" />
            </svg>
          </span>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
          <div>
            <p className="max-w-[40ch] text-lg font-medium leading-snug md:text-xl">{t.close}</p>
            <p className="wide mt-3 text-2xl text-teal md:text-3xl">{t.doubt}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="btn btn-light"
              onClick={() => {
                touched.current = true;
                sheet.current!.style.transition = "opacity 0.5s";
                sheet.current!.style.opacity = "0";
              }}
            >
              {t.wipe}
            </button>
            {faces.length > 1 && (
              <button type="button" className="btn btn-light" onClick={() => setAt((at + 1) % faces.length)}>
                {t.again}
              </button>
            )}
            <Link href="#contact" className="btn btn-primary">{t.start}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
