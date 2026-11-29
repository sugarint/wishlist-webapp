-- Store discovery (SerpApi) has been dropped entirely in favour of a plain
-- single-link price tracker — api_usage and its helper function existed
-- only to budget SerpApi calls, so both go.
drop function if exists try_increment_api_usage(text, text, integer);
drop table if exists api_usage;
