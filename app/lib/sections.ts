/** The shelves our work is sorted into on the homepage. */
export const SECTIONS = ["Restaurants", "Brands", "Systems", "Portfolios"] as const;
export type Section = (typeof SECTIONS)[number];

export const isSection = (value: unknown): value is Section => SECTIONS.includes(value as Section);

const GUESS: [Section, RegExp][] = [
  ["Restaurants", /restaurant|caf[eé]|food/i],
  ["Systems", /platform|system|booking|dashboard|parliament/i],
  ["Brands", /e-?commerce|\bstore\b|\bshop\b|brand/i],
  ["Portfolios", /portfolio|personal/i],
];

/** The section picked in the dashboard, or a guess from the title and tags. */
export function sectionOf(project: { section?: string | null; title: string; tags: string[] }): Section {
  if (isSection(project.section)) return project.section;
  for (const text of [project.title, project.tags.join(" ")]) {
    const found = GUESS.find(([, match]) => match.test(text));
    if (found) return found[0];
  }
  return "Brands";
}
