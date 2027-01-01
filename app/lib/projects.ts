import { cache } from "react";
import { coverFor, phoneFor } from "@/app/lib/covers";
import { sectionOf, type Section } from "@/app/lib/sections";
import { createClient } from "@/app/lib/supabase/server";

export type Testimonial = {
  name: string;
  role: string;
  rating: number;
  quote: string;
};

export type Project = {
  slug: string;
  title: string;
  role: string;
  year: number;
  tagline: string;
  description: string;
  tags: string[];
  stack: string[];
  image_url: string;
  /** The same site on a phone. */
  phone_url: string | null;
  /** What the client had before we redid it. */
  before_url: string | null;
  section: Section;
  logo_url: string | null;
  /** Texts written for the site in the dashboard; empty until they are. */
  summary: string | null;
  ar: { name: string | null; kind: string | null; summary: string | null; description: string | null };
  live_url: string | null;
  featured: boolean;
  gallery: string[];
  testimonial: Testimonial;
};

export type ProjectRow = {
  slug: string;
  title: string;
  role: string;
  year: number;
  tagline: string;
  description: string;
  tags: string[] | null;
  stack: string[] | null;
  image_url: string;
  live_url: string | null;
  featured: boolean | null;
  gallery_urls: string[] | null;
  // added by migration 019
  mobile_image_url?: string | null;
  before_image_url?: string | null;
  section?: string | null;
  // added by migration 020
  logo_url?: string | null;
  summary?: string | null;
  name_ar?: string | null;
  kind_ar?: string | null;
  summary_ar?: string | null;
  description_ar?: string | null;
  testimonial_name: string;
  testimonial_role: string;
  testimonial_rating: number;
  testimonial_quote: string;
};

const COLUMNS =
  "slug,title,role,year,tagline,description,tags,stack,image_url,live_url,featured,gallery_urls,testimonial_name,testimonial_role,testimonial_rating,testimonial_quote";
const PICTURES = ",mobile_image_url,before_image_url,section";
const TEXTS = ",logo_url,summary,name_ar,kind_ar,summary_ar,description_ar";

export function mapRow(row: ProjectRow): Project {
  return {
    slug: row.slug,
    title: row.title,
    role: row.role,
    year: row.year,
    tagline: row.tagline,
    description: row.description,
    tags: row.tags ?? [],
    stack: row.stack ?? [],
    image_url: coverFor(row.image_url),
    phone_url: row.mobile_image_url || phoneFor(row.slug),
    before_url: row.before_image_url || null,
    section: sectionOf({ section: row.section, title: row.title, tags: row.tags ?? [] }),
    logo_url: row.logo_url || null,
    summary: row.summary || null,
    ar: { name: row.name_ar || null, kind: row.kind_ar || null, summary: row.summary_ar || null, description: row.description_ar || null },
    live_url: /^https?:\/\//i.test(row.live_url ?? "") ? row.live_url : null,
    featured: row.featured ?? false,
    gallery: row.gallery_urls ?? [],
    testimonial: {
      name: row.testimonial_name,
      role: row.testimonial_role,
      rating: row.testimonial_rating,
      quote: row.testimonial_quote,
    },
  };
}

// Cached per request: metadata, the page body and its neighbours all read the
// same list.
export const getVisibleProjects = cache(async (): Promise<Project[]> => {
  const supabase = await createClient();
  const read = (columns: string) =>
    supabase.from("projects").select(columns).eq("is_visible", true).order("sort_order", { ascending: true });
  let { data, error } = await read(COLUMNS + PICTURES + TEXTS);
  // 42703: migration 020, or 019 before it, hasn't been run yet
  if (error?.code === "42703") ({ data, error } = await read(COLUMNS + PICTURES));
  if (error?.code === "42703") ({ data, error } = await read(COLUMNS));

  if (error || !data) {
    if (error) console.warn("Failed to load projects:", error.message);
    return [];
  }

  return (data as unknown as ProjectRow[]).map(mapRow);
});

