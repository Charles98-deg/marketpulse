-- Server-side rate limits for public Gemini analysis.
-- The stored key is an HMAC of the requester address; raw addresses are never stored.
create table if not exists public.api_rate_limits (
  rate_key text primary key check (rate_key ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 1),
  updated_at timestamptz not null default now()
);

create index if not exists api_rate_limits_updated_at_idx
  on public.api_rate_limits (updated_at);

alter table public.api_rate_limits enable row level security;
revoke all on public.api_rate_limits from public, anon, authenticated;
grant all on public.api_rate_limits to service_role;

create or replace function public.consume_marketpulse_analysis_limit(
  p_rate_key text,
  p_window_seconds integer,
  p_max_requests integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request_count integer;
begin
  if p_rate_key is null or p_rate_key !~ '^[0-9a-f]{64}
    raise exception 'invalid_rate_limit_arguments' using errcode = '22023';
  end if;

  insert into public.api_rate_limits as current_limit (
    rate_key,
    window_started_at,
    request_count,
    updated_at
  )
  values (p_rate_key, now(), 1, now())
  on conflict (rate_key) do update
    set window_started_at = case
          when current_limit.window_started_at <= now() - pg_catalog.make_interval(secs => p_window_seconds::double precision)
            then now()
          else current_limit.window_started_at
        end,
        request_count = case
          when current_limit.window_started_at <= now() - pg_catalog.make_interval(secs => p_window_seconds::double precision)
            then 1
          else current_limit.request_count + 1
        end,
        updated_at = now()
  returning request_count into v_request_count;

  delete from public.api_rate_limits
  where updated_at < now() - interval '2 days';

  return v_request_count <= p_max_requests;
end;
$$;

revoke all on function public.consume_marketpulse_analysis_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_marketpulse_analysis_limit(text, integer, integer) to service_role;

    or not ((p_window_seconds = 60 and p_max_requests = 4)
      or (p_window_seconds = 86400 and p_max_requests = 30)) then
    raise exception 'invalid_rate_limit_arguments' using errcode = '22023';
  end if;

  insert into public.api_rate_limits as current_limit (
    rate_key,
    window_started_at,
    request_count,
    updated_at
  )
  values (p_rate_key, now(), 1, now())
  on conflict (rate_key) do update
    set window_started_at = case
          when current_limit.window_started_at <= now() - pg_catalog.make_interval(secs => p_window_seconds::double precision)
            then now()
          else current_limit.window_started_at
        end,
        request_count = case
          when current_limit.window_started_at <= now() - pg_catalog.make_interval(secs => p_window_seconds::double precision)
            then 1
          else current_limit.request_count + 1
        end,
        updated_at = now()
  returning request_count into v_request_count;

  delete from public.api_rate_limits
  where updated_at < now() - interval '2 days';

  return v_request_count <= p_max_requests;
end;
$$;

revoke all on function public.consume_marketpulse_analysis_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_marketpulse_analysis_limit(text, integer, integer) to service_role;
