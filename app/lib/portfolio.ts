import { PROJECTS_AR, TYPES_AR } from "./arabic";
import type { Lang } from "./lang";
import type { Project } from "./projects";
import type { Section } from "./sections";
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
  /** The other language's name and kind, so search finds both. */
  also: string;
  image: string;
  mobileImage: string | null;
  section: Section;
  live: string | null;
};

// Some titles in the dashboard say what the site is, not whose it is. A title
// edited there no longer matches, and is shown as written.
const BRANDS: Record<string, string> = {
  "Toma Restaurant": "Toma",
  "Fashion Store": "ASHE",
  Skincare: "Tuana",
  "Luxury Perfume": "Blossom",
  "Online Coaching": "FORGE",
  Gym: "FitPhysique",
  "Dried Fruits": "Could Crunch",
  "Massage Booking": "Captain Sultan",
  "Perfumes & Accessories": "Whiff Wear",
};

export const brandOf = (title: string) => BRANDS[splitTitle(title).name] ?? splitTitle(title).name;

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

export function toWorkItem(project: Project, lang: Lang = "en"): WorkItem {
  const { name, kind } = splitTitle(project.title);
  const study = CASE_STUDIES[project.slug];
  const types = typesOf(project);
  const arabic = PROJECTS_AR[project.slug];
  const here = {
    name: BRANDS[name] ?? name,
    kind: kind ?? types[0],
    summary: project.summary || study?.summary || project.tagline || firstSentence(project.description),
    description: project.description,
  };
  const inArabic = {
    name: project.ar.name || arabic?.name || here.name,
    kind: project.ar.kind || arabic?.kind || TYPES_AR[types[0]] || here.kind,
    summary: project.ar.summary || arabic?.summary || here.summary,
    description: project.ar.description || arabic?.description || here.description,
  };
  const { name: shown, kind: shownKind, summary, description } = lang === "ar" ? inArabic : here;
  return {
    slug: project.slug,
    name: shown,
    kind: shownKind,
    types,
    tags: project.tags,
    summary,
    description,
    also: lang === "ar" ? `${name} ${here.name} ${here.kind}` : `${name} ${inArabic.name} ${inArabic.kind}`,
    image: project.image_url,
    mobileImage: project.phone_url,
    section: project.section,
    live: project.live_url,
  };
}

/** Saved in place of a gallery when every picture was taken out on purpose. */
export const NO_SHOTS = "none";

/** Everything there is to show beyond the laptop and the phone. */
export function shotsOf(project: Project, lang: Lang = "en"): Shot[] {
  const { name } = toWorkItem(project, lang);
  const known = CASE_STUDIES[project.slug]?.shots ?? [];
  const alt = lang === "ar" ? `موقع ${name}` : `${name} website`;
  // chosen in the dashboard; until then, the ones that ship with the site
  const shots = project.gallery.length
    ? project.gallery.filter((src) => src !== NO_SHOTS).map((src): Shot => known.find((s) => s.src === src) ?? { src, kind: /-tall(-|\.)/.test(src) ? "mobile" : "desktop", alt })
    : known.filter((s) => s.kind === "desktop");
  return lang === "ar" ? shots.map((s) => ({ ...s, alt })) : shots;
}

/** Types actually present in the portfolio, most common first. */
export function countTypes(items: WorkItem[]) {
  const counts = new Map<string, number>();
  for (const item of items) for (const type of item.types) counts.set(type, (counts.get(type) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}
