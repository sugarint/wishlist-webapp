-- Creates a profiles row automatically whenever a new auth user signs up,
-- with a random unique share_slug and the default region/currency.

create function generate_share_slug()
returns text
language plpgsql
as $$
declare
  candidate text;
  tries integer := 0;
begin
  loop
    -- 8 url-safe base36 characters, e.g. "k3f9j2qx"
    candidate := (
      select string_agg(
        substr('0123456789abcdefghijklmnopqrstuvwxyz', (random() * 35)::int + 1, 1),
        ''
      )
      from generate_series(1, 8)
    );

    exit when not exists (select 1 from profiles where share_slug = candidate);

    tries := tries + 1;
    if tries > 20 then
      -- Fall back to a guaranteed-unique value rather than loop forever.
      candidate := replace(gen_random_uuid()::text, '-', '');
      exit;
    end if;
  end loop;

  return candidate;
end;
$$;

create function handle_new_user()
returns trigger
security definer
set search_path = public
language plpgsql
as $$
begin
  insert into public.profiles (id, email, region, currency, email_alerts, share_slug)
  values (
    new.id,
    new.email,
    'GB',
    'GBP',
    false,
    generate_share_slug()
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function handle_new_user();
