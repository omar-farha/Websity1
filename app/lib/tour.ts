import type { WorkItem } from "./portfolio";

/** How many projects the homepage opens with. */
export const OPENING = 5;

/** The opening shows the projects starred in the dashboard, in the dashboard's
 * order. Until one is starred it shows these. */
const TOUR = [
  "toma-restaurant-restaurant-website",
  "fashion-store-e-commerce-website",
  "safe-sahel-luxury-property-rental-platform",
  "skincare-e-commerce-website",
  "personal-portfolio-developer-portfolio",
];

export function tourOf(items: WorkItem[], featured: string[]) {
  const picked = (featured.length ? featured : TOUR).flatMap((slug) => items.filter((item) => item.slug === slug));
  return (picked.length ? picked : items).slice(0, OPENING);
}
