-- Atomically reserves a slot against a monthly API usage cap in one round
-- trip: inserts the first call of the month, or increments an existing
-- row only if it's still under the limit. Returns whether the call was
-- allowed (and counted) — false means the limit has been reached, so the
-- caller should skip the external API call entirely.
--
-- Called only from the service role (see src/lib/supabase/admin.ts); RLS
-- on api_usage has no policies at all, so this function is the only way
-- regular application code touches this table.
create function try_increment_api_usage(
  p_provider text,
  p_month text,
  p_limit integer
)
returns boolean
language plpgsql
as $$
declare
  affected integer;
begin
  insert into api_usage (provider, month, count)
  values (p_provider, p_month, 1)
  on conflict (provider, month)
  do update set count = api_usage.count + 1
  where api_usage.count < p_limit;

  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;
