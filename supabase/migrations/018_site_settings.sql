-- Site settings (tracking pixels) and the dashboard password.
-- Run once in the Supabase SQL editor. Until then the site simply loads no
-- pixels and the dashboard keeps using DASHBOARD_PASSWORD from the environment.

create table if not exists site_settings (
  id int primary key default 1 check (id = 1),
  meta_pixel_ids text[] not null default '{}',
  tiktok_pixel_ids text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table site_settings enable row level security;

-- Pixel IDs are visible in the page source anyway.
create policy "public_read_site_settings"
  on site_settings for select
  using (true);

insert into site_settings (id) values (1) on conflict (id) do nothing;

-- Holds only a salted scrypt hash. Row level security is on with no policies,
-- so nothing but the server's service role can read or write it.
create table if not exists dashboard_credentials (
  id int primary key default 1 check (id = 1),
  password_hash text not null,
  updated_at timestamptz not null default now()
);

alter table dashboard_credentials enable row level security;
