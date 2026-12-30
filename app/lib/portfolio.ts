import type { Project } from "./projects";
import { CASE_STUDIES, type Shot } from "./caseStudies";
import { splitTitle } from "./projectDisplay";

// What a visitor would call each kind of site. Read from the part of the
// title after the dash ("Fashion Store — E-Commerce Website"), so new projects
// sort themselves; anything that matches nothing falls back to its own
// dashboard categories.
const TYPES: { name: string; match: RegExp }[] = [
  { name: "E-commerce", match: /e-?commerce|\bstore\b|\bshop\b/i },
  { name: "Restaurants", match: /restaurant|caf[eé]|food/i },
  { name: "Platforms & Systems", match: /platform|system|booking|dashboard/i },
  { name: "Corporate Websites", match: /corporate|company|business/i },
  { name: "Personal Brands", match: /portfolio|personal/i },
];

export type WorkItem = {
  slug: string;
  name: string;
  kind: string;
  types: string[];
  tags: string[];
  summary: string;
  description: string;
  image: string;
  mobileImage: string | null;
  live: string | null;
};

function typesOf(project: Project): string[] {
  const { kind } = splitTitle(project.title);
  const byTag = TYPES.filter((t) => project.tags.includes(t.name)).map((t) => t.name);
  if (byTag.length) return byTag;
  for (const text of [kind, project.title, project.tagline]) {
    const found = text ? TYPES.find((t) => t.match.test(text)) : undefined;
    if (found) return [found.name];
  }
  return project.tags.length ? project.tags : ["Websites"];
}

function firstSentence(text: string) {
  return text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;
}

export function toWorkItem(project: Project): WorkItem {
  const { name, kind } = splitTitle(project.title);
  const study = CASE_STUDIES[project.slug];
  const types = typesOf(project);
  return {
    slug: project.slug,
    name,
    kind: kind ?? types[0],
    types,
    tags: project.tags,
    summary: study?.summary || project.tagline || firstSentence(project.description),
    description: project.description,
    image: project.image_url,
    mobileImage: study?.shots?.find((s) => s.kind === "mobile")?.src ?? null,
    live: project.live_url,
  };
}

/** Everything there is to show beyond the main screenshot. */
export function shotsOf(project: Project): Shot[] {
  const { name } = splitTitle(project.title);
  const uploaded = project.gallery.map((src): Shot => ({ src, kind: "desktop", alt: `${name} website` }));
  return [...(CASE_STUDIES[project.slug]?.shots ?? []), ...uploaded];
}

const DEFAULT_FEATURED = [
  "toma-restaurant-restaurant-website",
  "fashion-store-e-commerce-website",
  "safe-sahel-luxury-property-rental-platform",
];

/** The three doorways. "Featured" in the dashboard wins; the picks above and
 * then the dashboard order fill whatever is left. */
export function pickFeatured(projects: Project[]): Project[] {
  const picks = [
    ...projects.filter((p) => p.featured),
    ...DEFAULT_FEATURED.flatMap((slug) => projects.filter((p) => p.slug === slug)),
    ...projects,
  ];
  return [...new Set(picks)].slice(0, 3);
}

/** Types actually present in the portfolio, most common first. */
export function countTypes(items: WorkItem[]) {
  const counts = new Map<string, number>();
  for (const item of items) for (const type of item.types) counts.set(type, (counts.get(type) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

export function workHref(type: string) {
  return `/work?type=${encodeURIComponent(type)}`;
}
