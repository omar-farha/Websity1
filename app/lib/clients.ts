import type { Project } from "./projects";

/** Logos that ship with the site, by project. One uploaded in the dashboard
 * takes its place. Files are round-safe squares in public/logos. */
const LOGOS: Record<string, { name: string; file: string }> = {
  "toma-restaurant-restaurant-website": { name: "Toma", file: "toma" },
  "fashion-store-e-commerce-website": { name: "Ashe", file: "ashe" },
  "safe-sahel-luxury-property-rental-platform": { name: "Safe Sahel", file: "safe-sahel" },
  "skincare-e-commerce-website": { name: "Tuana Store", file: "tuana" },
  "online-coaching-coaching-platform": { name: "Forge", file: "forge" },
  "luxury-perfume-e-commerce-website": { name: "Blossom", file: "blossom" },
  "perfumes-accessories-e-commerce-website": { name: "Whiff Wear", file: "whiff-wear" },
  "dried-fruits-e-commerce-website": { name: "Could Crunch", file: "crunch" },
  "gym-fitness-training-platform": { name: "FitPhysique", file: "fitphysique" },
  "parliament-member-personal-website": { name: "بوابة النائب", file: "naeb" },
};

export type ClientLogo = { name: string; src: string };

export const logoFor = (slug: string): string | null => (LOGOS[slug] ? `/logos/${LOGOS[slug].file}-round.webp` : null);

/** The logos of everyone whose project is on the site, in the dashboard's order. */
export function logosOf(projects: Project[], names: string[]): ClientLogo[] {
  return projects.flatMap((p, i) => {
    const src = p.logo_url || logoFor(p.slug);
    return src ? [{ src, name: LOGOS[p.slug]?.name ?? names[i] }] : [];
  });
}
