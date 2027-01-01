-- Phone pictures, "before" pictures and homepage sections for the portfolio.
-- Run once in the Supabase SQL editor. Until then the site keeps working with
-- the pictures that ship with it, and the dashboard says what is missing.

alter table projects
  add column if not exists mobile_image_url text,
  add column if not exists before_image_url text,
  add column if not exists section text
    check (section is null or section in ('Restaurants', 'Brands', 'Systems', 'Portfolios'));
