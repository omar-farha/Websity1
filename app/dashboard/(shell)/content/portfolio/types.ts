export type PortfolioProject = {
  id: string;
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
  // missing until migration 019 is run
  mobile_image_url?: string | null;
  before_image_url?: string | null;
  section?: string | null;
  testimonial_name: string;
  testimonial_role: string;
  testimonial_rating: number;
  testimonial_quote: string;
  sort_order: number;
  is_visible: boolean;
  featured: boolean;
  created_at: string;
};
