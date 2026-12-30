"use client";

import { useEffect, useRef, useState } from "react";

/** Marks its element with data-on while it crosses the middle of a touch
 * screen, where there is no mouse to hover with. With `once` it stays on, on
 * every device. Until the script runs there is no mark, so nothing is dimmed. */
export default function InView({
  as: Tag = "div",
  once = false,
  className,
  children,
}: {
  as?: "div" | "li";
  once?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState<boolean | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || (!once && !window.matchMedia("(hover: none)").matches)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOn(entry.isIntersecting || (once && entry.boundingClientRect.top < 0));
        if (once && entry.isIntersecting) observer.disconnect();
      },
      { rootMargin: once ? "0px 0px -35% 0px" : "-38% 0px -38% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [once]);

  return (
    <Tag ref={ref as React.RefObject<never>} data-on={on ?? undefined} className={className}>
      {children}
    </Tag>
  );
}
