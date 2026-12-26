-- Stable idempotency key for public and future private AI analysis records.
alter table public.ai_analyses
  add column if not exists analysis_key text;

update public.ai_analyses
set analysis_key = 'legacy:' || id::text
where analysis_key is null;

alter table public.ai_analyses
  alter column analysis_key set not null;

create unique index if not exists ai_analyses_analysis_key_uidx
  on public.ai_analyses (analysis_key);
