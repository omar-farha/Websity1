import type { Section } from "@/app/lib/sections";

/** A project as the website shows it, with what can be edited about it. */
export type SiteProject = {
  id: string;
  slug: string;
  visible: boolean;
  section: Section;
  laptop: string;
  phone: string | null;
  before: string | null;
  logo: string | null;
  /** Uploaded here, so it can also be removed here. */
  uploaded: { phone: boolean; logo: boolean };
  /** Pictures on the project's own page. */
  gallery: string[];
  live: string;
  en: { name: string; kind: string; summary: string; description: string };
  ar: { name: string; kind: string; summary: string; description: string };
  role: string;
  year: number;
  stack: string;
  tags: string[];
  review: { name: string; role: string; quote: string } | null;
};

/** The part of a project's form to open at. */
export type Focus = "before" | "logo" | "review";
