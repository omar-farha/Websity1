import { cache } from "react";
import { coverFor } from "@/app/lib/covers";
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
  live_url: string | null;
  featured: boolean;
  gallery: string[];
  testimonial: Testimonial;
};

type ProjectRow = {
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
  testimonial_name: string;
  testimonial_role: string;
  testimonial_rating: number;
  testimonial_quote: string;
};

const COLUMNS =
  "slug,title,role,year,tagline,description,tags,stack,image_url,live_url,featured,gallery_urls,testimonial_name,testimonial_role,testimonial_rating,testimonial_quote";

function mapRow(row: ProjectRow): Project {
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
  const { data, error } = await supabase
    .from("projects")
    .select(COLUMNS)
    .eq("is_visible", true)
    .order("sort_order", { ascending: true });

  if (error || !data) {
    if (error) console.warn("Failed to load projects:", error.message);
    return [];
  }

  return (data as ProjectRow[]).map(mapRow);
});

