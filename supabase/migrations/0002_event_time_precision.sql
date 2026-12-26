-- Preserve the difference between a timestamped release and a date-only
-- calendar entry. A date-only meeting must never be rendered as midnight UTC.
alter table public.events
  add column if not exists event_time_precision text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_event_time_precision_check'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_event_time_precision_check
      check (event_time_precision is null or event_time_precision in ('instant', 'date_only'));
  end if;
end;
$$;

update public.events
set event_time_precision = 'instant'
where event_at is not null
  and event_time_precision is null;

insert into public.sources (id, publisher, source_type, source_url, description)
values (
  'federal-reserve-fomc-calendar',
  'Board of Governors of the Federal Reserve System — FOMC',
  'release_calendar',
  'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm',
  'Official FOMC meeting calendar. Future dates are tentative until confirmed.'
)
on conflict (id) do update set
  publisher = excluded.publisher,
  source_type = excluded.source_type,
  source_url = excluded.source_url,
  description = excluded.description;
