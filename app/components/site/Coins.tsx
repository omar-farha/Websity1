"use client";

import { useEffect, useRef } from "react";

type Coin = { x: number; y: number; vx: number; vy: number; r: number; a: number; va: number; skin: number; bumps: number };
type Edge = { ax: number; ay: number; bx: number; by: number; words: boolean };

const INK = "#07191e";
/** Face, mark */
const SKINS = [
  ["#ffffff", "#0fc6c5"],
  [INK, "#45f5ed"],
  ["#0fc6c5", "#ffffff"],
  ["#45f5ed", INK],
];
const STEP = 1 / 120;

/** Our logo as a handful of coins that really fall: they bounce off anything
 * in the same box marked `data-hit`, roll down anything marked `data-ledge`,
 * and get out of the way of the pointer. Press the box and another one drops.
 * With `away` the floor opens and they fall out; they come back after it. */
export default function Coins({ count, away = false, skins = [0, 1, 2, 3], className = "" }: { count: [phone: number, wide: number]; away?: boolean; skins?: number[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const leaving = useRef(away);
  const kick = useRef<() => void>(() => {});
  const [few, many] = count;
  const look = skins.join();

  useEffect(() => {
    const changed = leaving.current !== away;
    leaving.current = away;
    if (changed) kick.current();
  }, [away]);

  useEffect(() => {
    const canvas = ref.current;
    const box = canvas?.parentElement;
    const pen = canvas?.getContext("2d");
    if (!canvas || !box || !pen) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const use = look.split(",").map(Number);
    const mark = new window.Image();
    const coins: Coin[] = [];
    const faces = new Map<number, HTMLCanvasElement>();
    let edges: Edge[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let left = 0;
    let quiet = 0;
    let frames = 0;
    let visible = false;
    let lean = 0;
    let gone = false;
    let pour: ReturnType<typeof setTimeout>[] = [];
    const pointer = { x: -999, y: -999, vx: 0, vy: 0, at: 0 };

    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = box.clientWidth;
      h = box.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      measure();
      wake();
    };

    /** Where the words and cards are right now, as lines to bounce off. */
    const measure = () => {
      edges = [];
      const origin = box.getBoundingClientRect();
      box.querySelectorAll<HTMLElement>("[data-hit]").forEach((el) => {
        const r = el.getBoundingClientRect();
        const [l, t, rr, b] = [r.left - origin.left, r.top - origin.top, r.right - origin.left, r.bottom - origin.top];
        edges.push({ ax: l, ay: t, bx: rr, by: t, words: el.dataset.hit !== "rest" }, { ax: l, ay: t, bx: l, by: b, words: el.dataset.hit !== "rest" }, { ax: rr, ay: t, bx: rr, by: b, words: el.dataset.hit !== "rest" });
      });
      box.querySelectorAll<HTMLElement>("[data-ledge]").forEach((el) => {
        const r = el.getBoundingClientRect();
        const m = new DOMMatrix(getComputedStyle(el).transform);
        const scale = Math.hypot(m.a, m.b);
        const [cos, sin] = [m.a / scale, m.b / scale];
        const [hw, hh] = [(el.offsetWidth * scale) / 2, (el.offsetHeight * scale) / 2];
        const [cx, cy] = [r.left + r.width / 2 - origin.left, r.top + r.height / 2 - origin.top];
        edges.push({ ax: cx - hw * cos + hh * sin, ay: cy - hw * sin - hh * cos, bx: cx + hw * cos + hh * sin, by: cy + hw * sin - hh * cos, words: false });
      });
    };

    const drop = (x = w * (0.08 + Math.random() * 0.84), y = -80) => {
      if (coins.length >= Math.max(many, few) + 14) coins.shift();
      const base = w < 768 ? 17 : 30;
      const r = base + Math.random() * base * 0.85;
      coins.push({ x, y: y - r, vx: (Math.random() - 0.5) * 260, vy: 60, r, a: Math.random() * 6, va: (Math.random() - 0.5) * 7, skin: use[coins.length % use.length], bumps: 0 });
      wake();
    };

    const step = () => {
      const away = leaving.current;
      const now = performance.now();
      coins.forEach((c) => {
        if (away) {
          c.vy += 2600 * STEP;
        } else {
          c.vy += 1900 * STEP;
          c.vx += lean * 1500 * STEP;
          c.vx *= 1 - 0.25 * STEP;
        }
        const dx = c.x - pointer.x;
        const dy = c.y - pointer.y;
        const d = Math.hypot(dx, dy) || 1;
        const reach = c.r + 46;
        if (d < reach && now - pointer.at < 120) {
          const push = (1 - d / reach) * 9000 * STEP;
          c.vx += (dx / d) * push + pointer.vx * 0.05;
          c.vy += (dy / d) * push + pointer.vy * 0.05;
        }
        const speed = Math.hypot(c.vx, c.vy);
        if (speed > 2200) {
          c.vx *= 2200 / speed;
          c.vy *= 2200 / speed;
        }
        c.x += c.vx * STEP;
        c.y += c.vy * STEP;
        c.a += c.va * STEP;
        if (c.x < c.r || c.x > w - c.r) {
          c.x = Math.min(Math.max(c.x, c.r), w - c.r);
          c.vx *= -0.4;
        }
        if (away) return;
        if (c.y > h - c.r) {
          c.y = h - c.r;
          if (c.vy > 0) c.vy *= -0.35;
          c.vx *= 0.99;
          c.va += (c.vx / c.r - c.va) * 0.2;
        }
        for (const e of edges) {
          if (e.words && c.bumps > 1) continue;
          const ex = e.bx - e.ax;
          const ey = e.by - e.ay;
          const t = Math.min(1, Math.max(0, ((c.x - e.ax) * ex + (c.y - e.ay) * ey) / (ex * ex + ey * ey || 1)));
          const nx = c.x - (e.ax + ex * t);
          const ny = c.y - (e.ay + ey * t);
          const gap = Math.hypot(nx, ny) || 1;
          if (gap >= c.r) continue;
          const ux = nx / gap;
          const uy = ny / gap;
          c.x += ux * (c.r - gap);
          c.y += uy * (c.r - gap);
          const into = c.vx * ux + c.vy * uy;
          if (into < 0) {
            c.vx -= 1.42 * into * ux;
            c.vy -= 1.42 * into * uy;
          }
          // words are no shelf: a coin bounces on them twice, then falls behind
          if (e.words) c.bumps += into < -60 ? 1 : 0.06;
          c.va += ((c.vx * -uy + c.vy * ux) / c.r - c.va) * 0.2;
        }
      });
      for (let i = 0; i < coins.length; i++)
        for (let j = i + 1; j < coins.length; j++) {
          const a = coins[i];
          const b = coins[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const near = a.r + b.r;
          if (Math.abs(dx) > near || Math.abs(dy) > near) continue;
          const d = Math.hypot(dx, dy) || 1;
          if (d >= near) continue;
          const ux = dx / d;
          const uy = dy / d;
          const part = b.r / near;
          const fix = (near - d) * 0.8;
          a.x -= ux * fix * part;
          a.y -= uy * fix * part;
          b.x += ux * fix * (1 - part);
          b.y += uy * fix * (1 - part);
          const into = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
          if (into < 0) {
            a.vx += 1.3 * into * ux * part;
            a.vy += 1.3 * into * uy * part;
            b.vx -= 1.3 * into * ux * (1 - part);
            b.vy -= 1.3 * into * uy * (1 - part);
          }
        }
    };

    /** Each face is drawn once and then only turned. */
    const face = (skin: number) => {
      const ready = faces.get(skin);
      if (ready) return ready;
      const c = document.createElement("canvas");
      c.width = c.height = 220;
      const p = c.getContext("2d")!;
      const tint = document.createElement("canvas");
      tint.width = tint.height = 190;
      const q = tint.getContext("2d")!;
      if (mark.naturalWidth) q.drawImage(mark, 0, 0, 190, 190);
      q.globalCompositeOperation = "source-in";
      q.fillStyle = SKINS[skin][1];
      q.fillRect(0, 0, 190, 190);
      p.beginPath();
      p.arc(110, 110, 105, 0, 7);
      p.fillStyle = SKINS[skin][0];
      p.fill();
      p.lineWidth = 9;
      p.strokeStyle = INK;
      p.stroke();
      p.drawImage(tint, 15, 15);
      faces.set(skin, c);
      return c;
    };

    const draw = () => {
      pen.clearRect(0, 0, w, h);
      for (const c of coins) {
        pen.fillStyle = INK;
        pen.beginPath();
        pen.arc(c.x + c.r * 0.12, c.y + c.r * 0.12, c.r, 0, 7);
        pen.fill();
      }
      for (const c of coins) {
        pen.save();
        pen.translate(c.x, c.y);
        pen.rotate(c.a);
        pen.drawImage(face(c.skin), -c.r * 1.03, -c.r * 1.03, c.r * 2.06, c.r * 2.06);
        pen.restore();
      }
    };

    const frame = (now: number) => {
      raf = 0;
      left = Math.min(0.04, left + (now - last) / 1000);
      last = now;
      if (frames++ % 12 === 0 && !leaving.current) measure();
      while (left >= STEP) {
        step();
        left -= STEP;
      }
      draw();
      // at rest the loop stops until somebody touches something
      if (leaving.current) for (let i = coins.length - 1; i >= 0; i--) if (coins[i].y > h + 90) coins.splice(i, 1);
      const moving = coins.some((c) => Math.abs(c.vx) > 14 || Math.abs(c.vy) > 34);
      quiet = moving ? 0 : quiet + 1;
      if (quiet < 70) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      quiet = 0;
      if (raf || !visible || calm || gone) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    kick.current = () => {
      pour.forEach(clearTimeout);
      pour = [];
      if (!leaving.current && visible) start();
      wake();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = box.getBoundingClientRect();
      const [x, y] = [e.clientX - r.left, e.clientY - r.top];
      pointer.vx = Math.max(-60, Math.min(60, x - pointer.x));
      pointer.vy = Math.max(-60, Math.min(60, y - pointer.y));
      pointer.x = x;
      pointer.y = y;
      pointer.at = performance.now();
      wake();
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element).closest("a, button, input")) return;
      const r = box.getBoundingClientRect();
      const [x, y] = [e.clientX - r.left, e.clientY - r.top];
      const hit = coins.find((c) => Math.hypot(c.x - x, c.y - y) < c.r + 8);
      if (hit) {
        hit.vy = -1100;
        hit.vx = (hit.x - x) * 14;
        hit.va = 14;
        wake();
      } else if (!leaving.current) drop(x, y);
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      const next = Math.max(-1, Math.min(1, (e.gamma ?? 0) / 40));
      if (Math.abs(next - lean) < 0.04) return;
      lean = next;
      wake();
    };

    const start = () => {
      const n = w < 768 ? few : many;
      if (calm) {
        // no falling: a few lie along the floor from the start
        for (let i = 0; i < Math.ceil(n / 2); i++) drop((w * (i + 0.5)) / Math.ceil(n / 2), h * 0.6);
        measure();
        for (let i = 0; i < 500; i++) step();
        draw();
        return;
      }
      pour = Array.from({ length: Math.max(0, n - coins.length) }, (_, i) => setTimeout(drop, 250 + i * 130));
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!coins.length && !pour.length && !leaving.current) start();
      else wake();
    }, { threshold: 0.15 });
    const resized = new ResizeObserver(size);

    mark.onload = mark.onerror = () => {
      if (gone) return;
      resized.observe(box);
      seen.observe(box);
    };
    mark.src = "/logos/mark.webp";
    box.addEventListener("pointermove", onMove);
    box.addEventListener("click", onClick);
    if (!calm && window.matchMedia("(hover: none)").matches) window.addEventListener("deviceorientation", onTilt);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      pour.forEach(clearTimeout);
      seen.disconnect();
      resized.disconnect();
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("click", onClick);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [few, many, look]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
