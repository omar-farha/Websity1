import type { WorkItem } from "./portfolio";

/** How many projects the homepage opens with. */
export const OPENING = 3;

/** The opening shows the projects picked in the dashboard, in the dashboard's
 * order. Places nobody picked go to these. */
const TOUR = [
  "toma-restaurant-restaurant-website",
  "fashion-store-e-commerce-website",
  "safe-sahel-luxury-property-rental-platform",
];

export function tourOf(items: WorkItem[], featured: string[]) {
  const picked = [...featured, ...TOUR].flatMap((slug) => items.filter((item) => item.slug === slug));
  return [...new Set([...picked, ...items])].slice(0, OPENING);
}
