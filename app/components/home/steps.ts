import { smooth } from "@/app/lib/lenis";

const DURATION = 1050;
/** Two wheel events further apart than this belong to different gestures. */
const QUIET = 140;
const SWIPE = 32;

const glide = (t: number) => 1 - Math.pow(1 - t, 2.8);

type Options = {
  /** Scroll positions of the stops, top to bottom; the last one is where the
   * ordinary page begins. Empty means scroll freely. */
  measure: () => number[];
  /** Called when the page sets off for a stop, or has been left at one. */
  onStop: (index: number) => void;
};

/** One gesture is one move: a wheel turn, swipe or key press goes to the next
 * stop and rests there. Below the last stop the page scrolls normally. */
export function walkInSteps({ measure: find, onStop }: Options) {
  let stops: number[] = [];
  let raf = 0;
  let lastWheel = 0;
  let lastSize = 0;
  let rising = 0;
  let spent = false; // the current wheel gesture has already made its move
  let idle = 0;
  let touch: { x: number; y: number; mode: "undecided" | "step" | "native" | "done" } | null = null;
  let lastY = window.scrollY;
  let heading = 1;

  const measure = () => {
    stops = find();
  };
  const nearest = () => {
    const y = window.scrollY;
    return stops.reduce((best, s, i) => (Math.abs(s - y) < Math.abs(stops[best] - y) ? i : best), 0);
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const glideTo = (to: number) => {
    stop();
    onStop(stops.indexOf(to));
    const from = window.scrollY;
    // Cancels any momentum the smooth scroller still holds.
    smooth.current?.scrollTo(from, { immediate: true, force: true });
    const began = performance.now();
    const frame = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / DURATION));
      window.scrollTo({ top: from + (to - from) * glide(t), behavior: "instant" });
      raf = t < 1 ? requestAnimationFrame(frame) : 0;
    };
    raf = requestAnimationFrame(frame);
  };

  /** The next stop in a direction, or null where the page scrolls normally. */
  const nextStop = (direction: number) => {
    const y = window.scrollY;
    if (!stops.length || y > stops[stops.length - 1] + 2) return null;
    if (direction > 0) return stops.find((s) => s > y + 2) ?? null;
    return stops.findLast((s) => s < y - 2) ?? null;
  };

  const blocked = () => document.querySelector("dialog[open]") !== null;

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || blocked() || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const size = Math.abs(e.deltaY);
    // Trackpads keep sending ever smaller events after the fingers lift; a
    // pause, a sustained push or another full notch of a wheel is a new
    // gesture. One larger event is not: busy browsers merge several into one.
    // The event's own time is used, since a busy page handles events late.
    rising = size > lastSize * 1.1 + 1 ? rising + 1 : 0;
    const fresh = e.timeStamp - lastWheel > QUIET || rising >= 3 || (size >= 60 && size === lastSize);
    lastWheel = e.timeStamp;
    lastSize = size;
    if (!raf && fresh) spent = false;

    const target = raf || spent ? null : nextStop(Math.sign(e.deltaY));
    if (!raf && !spent && target === null) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (target === null) return;
    spent = true;
    glideTo(target);
  };

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touch = e.touches.length === 1 && !blocked() ? { x: t.clientX, y: t.clientY, mode: raf ? "done" : "undecided" } : null;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!touch || touch.mode === "native") return;
    if (e.touches.length > 1) {
      touch.mode = "native";
      return;
    }
    const dx = touch.x - e.touches[0].clientX;
    const dy = touch.y - e.touches[0].clientY;
    if (touch.mode === "undecided") {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) return;
      touch.mode = Math.abs(dy) > Math.abs(dx) && nextStop(Math.sign(dy)) !== null ? "step" : "native";
      if (touch.mode === "native") return;
    }
    if (e.cancelable) e.preventDefault();
    if (touch.mode === "step" && Math.abs(dy) > SWIPE) {
      const target = nextStop(Math.sign(dy));
      touch.mode = "done";
      if (target !== null) glideTo(target);
    }
  };
  const onTouchEnd = () => {
    touch = null;
    settleSoon();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || blocked()) return;
    const on = e.target as HTMLElement;
    if (on.closest("input, textarea, select, [contenteditable]")) return;
    const space = e.key === " " && !on.closest("button, a");
    const down = e.key === "ArrowDown" || e.key === "PageDown" || (space && !e.shiftKey);
    const up = e.key === "ArrowUp" || e.key === "PageUp" || (space && e.shiftKey);
    if (!down && !up) return;
    const target = nextStop(down ? 1 : -1);
    if (!raf && target === null) return;
    e.preventDefault();
    if (!raf && target !== null) glideTo(target);
  };

  // Momentum, the scrollbar or a focused link can leave the page between two
  // stops; finish the move in the direction it was going.
  const settle = () => {
    if (raf || touch || !stops.length) return;
    onStop(nearest());
    const y = window.scrollY;
    const next = stops.findIndex((s) => s >= y - 2);
    if (next < 1 || Math.abs(stops[next] - y) <= 2) return;
    const before = stops[next - 1];
    const part = (y - before) / (stops[next] - before);
    glideTo(part > (heading > 0 ? 0.15 : 0.85) ? stops[next] : before);
  };
  const settleSoon = () => {
    window.clearTimeout(idle);
    idle = window.setTimeout(settle, 160);
  };
  const onScroll = () => {
    const y = window.scrollY;
    if (y !== lastY) heading = Math.sign(y - lastY);
    lastY = y;
    if (raf) return;
    // Below the stops the visitor would come back in at the last one.
    if (stops.length && y > stops[stops.length - 1]) onStop(stops.length - 1);
    settleSoon();
  };

  // A menu or button jump always wins over a move in progress.
  const onClick = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href*='#']")) stop();
  };

  measure();
  if (stops.length) onStop(nearest());
  const resized = new ResizeObserver(measure);
  resized.observe(document.body);
  window.addEventListener("resize", measure);
  // Capture: these run before the smooth scroller sees the same event.
  window.addEventListener("wheel", onWheel, { passive: false, capture: true });
  window.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("touchcancel", onTouchEnd, { passive: true });
  window.addEventListener("keydown", onKey);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("click", onClick, { capture: true });

  const end = () => {
    stop();
    window.clearTimeout(idle);
    resized.disconnect();
    window.removeEventListener("resize", measure);
    window.removeEventListener("wheel", onWheel, { capture: true });
    window.removeEventListener("touchstart", onTouchStart, { capture: true });
    window.removeEventListener("touchmove", onTouchMove, { capture: true });
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("touchcancel", onTouchEnd);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("click", onClick, { capture: true });
  };
  return {
    end,
    to: (index: number) => {
      const stop = stops[index];
      if (stop !== undefined) glideTo(stop);
    },
  };
}
