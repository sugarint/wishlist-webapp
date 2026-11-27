-- Wishlist app: core schema (build step 1 "Foundation")
-- Tables, enums, indexes and the updated_at trigger for: profiles, items,
-- listings, price_history, alerts, api_usage. See docs/SPEC.md section 5.

-- gen_random_uuid() / gen_random_bytes()
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type item_status as enum ('active', 'archived');
create type listing_source as enum ('pasted', 'serpapi', 'manual');
create type alert_reason as enum ('drop_5pct', 'on_sale');

-- ---------------------------------------------------------------------------
-- Reusable updated_at trigger
-- ---------------------------------------------------------------------------

create function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  region text not null default 'GB',
  currency text not null default 'GBP',
  email_alerts boolean not null default false,
  share_slug text not null unique,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- items
-- ---------------------------------------------------------------------------

create table items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  title text not null,
  brand text,
  gtin text,
  image_url text,
  source_url text not null,
  note text,
  status item_status not null default 'active',
  last_alerted_best_price numeric(12, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index items_user_id_idx on items (user_id);
create index items_user_id_status_idx on items (user_id, status);

create trigger items_set_updated_at
  before update on items
  for each row
  execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- listings
-- ---------------------------------------------------------------------------

create table listings (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items (id) on delete cascade,
  store_name text not null,
  url text not null,
  price numeric(12, 2),
  original_price numeric(12, 2),
  currency text,
  on_sale boolean not null default false,
  in_stock boolean,
  source listing_source not null default 'pasted',
  last_checked_at timestamptz,
  last_check_ok boolean not null default false,
  created_at timestamptz not null default now()
);

create index listings_item_id_idx on listings (item_id);

-- ---------------------------------------------------------------------------
-- price_history
-- ---------------------------------------------------------------------------

create table price_history (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  price numeric(12, 2),
  original_price numeric(12, 2),
  on_sale boolean not null default false,
  checked_at timestamptz not null default now()
);

create index price_history_listing_id_idx on price_history (listing_id);

-- ---------------------------------------------------------------------------
-- alerts
-- ---------------------------------------------------------------------------

create table alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  item_id uuid not null references items (id) on delete cascade,
  listing_id uuid not null references listings (id) on delete cascade,
  old_price numeric(12, 2),
  new_price numeric(12, 2),
  reason alert_reason not null,
  seen boolean not null default false,
  emailed boolean not null default false,
  created_at timestamptz not null default now()
);

create index alerts_user_id_idx on alerts (user_id);
create index alerts_item_id_idx on alerts (item_id);
create index alerts_listing_id_idx on alerts (listing_id);

-- ---------------------------------------------------------------------------
-- api_usage
-- ---------------------------------------------------------------------------

-- Global, app-level counters (not per-user). Written only by server-side
-- code using the service role key — see the RLS migration for details.
create table api_usage (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  month text not null, -- 'YYYY-MM'
  count integer not null default 0
);

create unique index api_usage_provider_month_idx on api_usage (provider, month);
