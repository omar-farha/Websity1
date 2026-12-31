import type { WorkItem } from "./portfolio";

/** Where scrolling stops in the opening; projects marked featured in the
 * dashboard are added after these. */
const TOUR = [
  "toma-restaurant-restaurant-website",
  "fashion-store-e-commerce-website",
  "safe-sahel-luxury-property-rental-platform",
  "perfumes-accessories-e-commerce-website",
  "personal-portfolio-developer-portfolio",
];

export function tourOf(items: WorkItem[], featured: string[]) {
  const picked = [...new Set([...TOUR, ...featured])].flatMap((slug) => items.filter((item) => item.slug === slug));
  return (picked.length ? picked : items).slice(0, 5);
}
