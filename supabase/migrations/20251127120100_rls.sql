-- Row level security: users can only read/write their own data.
-- The public share page (later step) will read through a server-side
-- query using the service role, bypassing these policies deliberately.

alter table profiles enable row level security;
alter table items enable row level security;
alter table listings enable row level security;
alter table price_history enable row level security;
alter table alerts enable row level security;
alter table api_usage enable row level security;

-- ---------------------------------------------------------------------------
-- profiles: a user can read/update only their own row.
-- (Row creation happens via the handle_new_user trigger, security definer —
-- see the profile-trigger migration. No insert policy is needed for users.)
-- ---------------------------------------------------------------------------

create policy "profiles_select_own"
  on profiles for select
  using (id = auth.uid());

create policy "profiles_update_own"
  on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- items: full CRUD, scoped to the owning user.
-- ---------------------------------------------------------------------------

create policy "items_select_own"
  on items for select
  using (user_id = auth.uid());

create policy "items_insert_own"
  on items for insert
  with check (user_id = auth.uid());

create policy "items_update_own"
  on items for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "items_delete_own"
  on items for delete
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- listings: scoped through the owning item.
-- ---------------------------------------------------------------------------

create policy "listings_select_own"
  on listings for select
  using (
    exists (
      select 1 from items
      where items.id = listings.item_id
        and items.user_id = auth.uid()
    )
  );

create policy "listings_insert_own"
  on listings for insert
  with check (
    exists (
      select 1 from items
      where items.id = listings.item_id
        and items.user_id = auth.uid()
    )
  );

create policy "listings_update_own"
  on listings for update
  using (
    exists (
      select 1 from items
      where items.id = listings.item_id
        and items.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from items
      where items.id = listings.item_id
        and items.user_id = auth.uid()
    )
  );

create policy "listings_delete_own"
  on listings for delete
  using (
    exists (
      select 1 from items
      where items.id = listings.item_id
        and items.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- price_history: scoped through listing -> item -> user.
-- ---------------------------------------------------------------------------

create policy "price_history_select_own"
  on price_history for select
  using (
    exists (
      select 1 from listings
      join items on items.id = listings.item_id
      where listings.id = price_history.listing_id
        and items.user_id = auth.uid()
    )
  );

create policy "price_history_insert_own"
  on price_history for insert
  with check (
    exists (
      select 1 from listings
      join items on items.id = listings.item_id
      where listings.id = price_history.listing_id
        and items.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- alerts: user_id is denormalized onto the row, so this is direct.
-- ---------------------------------------------------------------------------

create policy "alerts_select_own"
  on alerts for select
  using (user_id = auth.uid());

create policy "alerts_update_own"
  on alerts for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- No insert/delete policy for regular users: alerts are created by the
-- price-tracking cron job (a later build step) using the service role.

-- ---------------------------------------------------------------------------
-- api_usage: no policies at all. RLS is enabled with zero grants to the
-- `authenticated` and `anon` roles, so regular users get no access in
-- either direction. Only the service role (which bypasses RLS entirely)
-- can read or write this table — used later by the SerpApi usage counter
-- and the price-tracking cron job.
-- ---------------------------------------------------------------------------
