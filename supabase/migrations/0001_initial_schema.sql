-- MarketPulse initial production schema.
-- Public market evidence is read-only to browser clients. Trusted ingestion
-- writes through server-side service-role credentials and never from the browser.

create table if not exists public.sources (
  id text primary key,
  publisher text not null,
  source_type text not null check (source_type in ('economic_api', 'release_calendar', 'rss', 'news', 'market_data')),
  source_url text not null,
  description text not null default '',
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id text primary key,
  source_id text references public.sources(id) on delete set null,
  event_type text not null check (event_type in ('official_schedule', 'official_announcement', 'headline', 'market_event')),
  category text not null check (category in ('Macro', 'Central banks', 'Geopolitics')),
  title text not null,
  summary text not null default '',
  publisher text not null,
  published_at timestamptz,
  event_at timestamptz,
  received_at timestamptz not null,
  state text not null check (state in ('scheduled', 'published', 'developing', 'unverified')),
  verification_state text not null check (verification_state in ('confirmed', 'developing', 'unverified')),
  verification_reason text not null default '',
  affected_instruments text[] not null default '{}',
  facts jsonb not null default '[]'::jsonb,
  interpretation text not null default '',
  uncertainty jsonb not null default '[]'::jsonb,
  source_url text not null,
  is_illustrative boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cardinality(affected_instruments) <= 20)
);

create index if not exists events_event_at_idx on public.events (event_at desc nulls last);
create index if not exists events_published_at_idx on public.events (published_at desc nulls last);
create index if not exists events_category_idx on public.events (category, state);

-- Every distinct source revision is retained, even as the events table
-- exposes the latest normalized state for fast reads.
create table if not exists public.event_revisions (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.events(id) on delete cascade,
  source_id text not null references public.sources(id) on delete restrict,
  source_record_id text not null,
  revision_hash text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  unique (source_id, source_record_id, revision_hash)
);

create index if not exists event_revisions_event_received_idx
  on public.event_revisions (event_id, received_at desc);

create table if not exists public.event_sources (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.events(id) on delete cascade,
  source_id text not null references public.sources(id) on delete restrict,
  source_record_id text not null,
  source_url text not null,
  published_at timestamptz,
  received_at timestamptz not null,
  is_primary boolean not null default false,
  evidence jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (source_id, source_record_id)
);

create index if not exists event_sources_event_id_idx on public.event_sources (event_id);
create index if not exists event_sources_source_id_idx on public.event_sources (source_id, received_at desc);

-- Append-only observations: revisions create new rows instead of overwriting
-- the value that was originally published.
create table if not exists public.economic_series_observations (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references public.sources(id) on delete restrict,
  series_id text not null,
  series_name text not null,
  observation_period text not null,
  observation_year integer not null,
  value numeric,
  unit text not null,
  seasonal_adjustment text,
  footnotes jsonb not null default '[]'::jsonb,
  published_at timestamptz,
  received_at timestamptz not null,
  revision_of uuid references public.economic_series_observations(id) on delete set null,
  is_current boolean not null default true,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create unique index if not exists economic_observation_current_unique
  on public.economic_series_observations (source_id, series_id, observation_period, observation_year)
  where is_current = true;
create index if not exists economic_observations_series_period_idx
  on public.economic_series_observations (series_id, observation_year desc, observation_period desc);

create table if not exists public.market_snapshots (
  id uuid primary key default gen_random_uuid(),
  symbol text not null check (symbol in ('NAS100', 'US30', 'US500', 'XAUUSD')),
  price numeric not null check (price > 0),
  currency text not null,
  provider text not null,
  venue text,
  observed_at timestamptz not null,
  received_at timestamptz not null,
  delay_seconds integer check (delay_seconds is null or delay_seconds >= 0),
  is_delayed boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists market_snapshots_symbol_time_idx
  on public.market_snapshots (symbol, observed_at desc);

create table if not exists public.ai_analyses (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.events(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  model_provider text not null,
  model_name text not null,
  prompt_version text not null,
  evidence_refs jsonb not null default '[]'::jsonb,
  analysis jsonb not null,
  confidence numeric check (confidence is null or (confidence >= 0 and confidence <= 1)),
  created_at timestamptz not null default now()
);

create index if not exists ai_analyses_event_created_idx
  on public.ai_analyses (event_id, created_at desc);

create table if not exists public.source_health (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references public.sources(id) on delete cascade,
  status text not null check (status in ('available', 'unavailable', 'stale')),
  checked_at timestamptz not null,
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  message text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists source_health_latest_idx
  on public.source_health (source_id, checked_at desc);

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Main watchlist',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.watchlist_instruments (
  id uuid primary key default gen_random_uuid(),
  watchlist_id uuid not null references public.watchlists(id) on delete cascade,
  symbol text not null check (symbol in ('NAS100', 'US30', 'US500', 'XAUUSD')),
  created_at timestamptz not null default now(),
  unique (watchlist_id, symbol)
);

create table if not exists public.saved_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null references public.events(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function public.set_updated_at() from public, anon, authenticated;

drop trigger if exists user_profiles_set_updated_at on public.user_profiles;
create trigger user_profiles_set_updated_at
before update on public.user_profiles
for each row execute function public.set_updated_at();

drop trigger if exists watchlists_set_updated_at on public.watchlists;
create trigger watchlists_set_updated_at
before update on public.watchlists
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  default_watchlist_id uuid;
begin
  insert into public.user_profiles (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.watchlists (user_id, name)
  values (new.id, 'Main watchlist')
  on conflict (user_id, name) do update set name = excluded.name
  returning id into default_watchlist_id;

  insert into public.watchlist_instruments (watchlist_id, symbol)
  select default_watchlist_id, symbol
  from unnest(array['NAS100', 'US30', 'US500', 'XAUUSD']::text[]) as instruments(symbol)
  on conflict (watchlist_id, symbol) do nothing;

  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.sources enable row level security;
alter table public.events enable row level security;
alter table public.event_sources enable row level security;
alter table public.event_revisions enable row level security;
alter table public.economic_series_observations enable row level security;
alter table public.market_snapshots enable row level security;
alter table public.ai_analyses enable row level security;
alter table public.source_health enable row level security;
alter table public.user_profiles enable row level security;
alter table public.watchlists enable row level security;
alter table public.watchlist_instruments enable row level security;
alter table public.saved_events enable row level security;

-- Public market evidence is readable without login. No browser write policies
-- exist for ingestion-owned tables; service-role writes bypass RLS server-side.
drop policy if exists "Public can read sources" on public.sources;
create policy "Public can read sources" on public.sources
for select to anon, authenticated using (true);

drop policy if exists "Public can read events" on public.events;
create policy "Public can read events" on public.events
for select to anon, authenticated using (true);

drop policy if exists "Public can read event revisions" on public.event_revisions;
create policy "Public can read event revisions" on public.event_revisions
for select to anon, authenticated using (true);

drop policy if exists "Public can read event sources" on public.event_sources;
create policy "Public can read event sources" on public.event_sources
for select to anon, authenticated using (true);

drop policy if exists "Public can read economic observations" on public.economic_series_observations;
create policy "Public can read economic observations" on public.economic_series_observations
for select to anon, authenticated using (true);

drop policy if exists "Public can read market snapshots" on public.market_snapshots;
create policy "Public can read market snapshots" on public.market_snapshots
for select to anon, authenticated using (true);

drop policy if exists "Public can read source health" on public.source_health;
create policy "Public can read source health" on public.source_health
for select to anon, authenticated using (true);

drop policy if exists "Users can read public or own analyses" on public.ai_analyses;
create policy "Users can read public or own analyses" on public.ai_analyses
for select to anon, authenticated
using (visibility = 'public' or user_id = (select auth.uid()));

drop policy if exists "Users can read own profile" on public.user_profiles;
create policy "Users can read own profile" on public.user_profiles
for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "Users can insert own profile" on public.user_profiles;
create policy "Users can insert own profile" on public.user_profiles
for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "Users can update own profile" on public.user_profiles;
create policy "Users can update own profile" on public.user_profiles
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can manage own watchlists" on public.watchlists;
create policy "Users can manage own watchlists" on public.watchlists
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can manage own watchlist instruments" on public.watchlist_instruments;
create policy "Users can manage own watchlist instruments" on public.watchlist_instruments
for all to authenticated
using (
  exists (
    select 1 from public.watchlists
    where watchlists.id = watchlist_instruments.watchlist_id
      and watchlists.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.watchlists
    where watchlists.id = watchlist_instruments.watchlist_id
      and watchlists.user_id = (select auth.uid())
  )
);

drop policy if exists "Users can manage own saved events" on public.saved_events;
create policy "Users can manage own saved events" on public.saved_events
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

grant usage on schema public to anon, authenticated;
grant select on
  public.sources,
  public.events,
  public.event_sources,
  public.event_revisions,
  public.economic_series_observations,
  public.market_snapshots,
  public.ai_analyses,
  public.source_health
to anon, authenticated;
grant select, insert, update on public.user_profiles to authenticated;
grant select, insert, update, delete on
  public.watchlists,
  public.watchlist_instruments,
  public.saved_events
to authenticated;

insert into public.sources (id, publisher, source_type, source_url, description)
values
  ('bls-public-data-api', 'U.S. Bureau of Labor Statistics', 'economic_api', 'https://www.bls.gov/developers/', 'Monthly CPI, unemployment and nonfarm employment series.'),
  ('bls-release-calendar', 'U.S. Bureau of Labor Statistics', 'release_calendar', 'https://www.bls.gov/schedule/news_release/bls.ics', 'Official scheduled economic release calendar.'),
  ('bls-cpi-atom', 'U.S. Bureau of Labor Statistics — Consumer Price Index', 'rss', 'https://www.bls.gov/feed/cpi.rss', 'Official published CPI news releases.'),
  ('bls-employment-atom', 'U.S. Bureau of Labor Statistics — Employment Situation', 'rss', 'https://www.bls.gov/feed/empsit.rss', 'Official published employment situation releases.'),
  ('federal-reserve-monetary-policy-rss', 'Board of Governors of the Federal Reserve System', 'rss', 'https://www.federalreserve.gov/feeds/press_monetary.xml', 'Official monetary-policy press releases and FOMC communications.'),
  ('bea-api', 'U.S. Bureau of Economic Analysis', 'economic_api', 'https://apps.bea.gov/api/', 'PCE, GDP and national income data. Connector pending API key.'),
  ('bea-personal-income-rss', 'U.S. Bureau of Economic Analysis — Personal Income and Outlays', 'rss', 'https://apps.bea.gov/rss/rss.xml', 'Official Personal Income and Outlays releases including PCE spending and income data.')
on conflict (id) do update set
  publisher = excluded.publisher,
  source_type = excluded.source_type,
  source_url = excluded.source_url,
  description = excluded.description;
