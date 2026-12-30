import type Lenis from "lenis";

/** The page's one smooth-scroll instance, shared so the hall can take over. */
export const smooth: { current: Lenis | null } = { current: null };
