create table if not exists public.beta_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text references public.events(id) on delete set null,
  category text not null check (
    category in ('data_accuracy', 'source_quality', 'ai_analysis', 'missing_event', 'usability', 'bug', 'other')
  ),
  rating smallint check (rating between 1 and 5),
  message text not null,
  status text not null default 'new' check (status in ('new', 'reviewing', 'resolved')),
  created_at timestamptz not null default now(),
  constraint beta_feedback_message_length check (char_length(message) between 5 and 4000)
);

create index if not exists beta_feedback_created_at_idx
  on public.beta_feedback (created_at desc);

create index if not exists beta_feedback_category_idx
  on public.beta_feedback (category, created_at desc);

alter table public.beta_feedback enable row level security;

-- Feedback is submitted only through the authenticated, rate-limited RPC.
-- No browser role receives direct table access or a read policy.
revoke all on public.beta_feedback from anon, authenticated;

create or replace function public.submit_beta_feedback(
  p_category text,
  p_rating smallint,
  p_message text,
  p_event_id text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_feedback_id uuid;
begin
  if v_user_id is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  -- Serialize submissions per user so concurrent requests cannot bypass
  -- the one-feedback-per-minute rule.
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  if exists (
    select 1
    from public.beta_feedback
    where user_id = v_user_id
      and created_at >= now() - interval '1 minute'
  ) then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  insert into public.beta_feedback (user_id, event_id, category, rating, message)
  values (v_user_id, p_event_id, p_category, p_rating, p_message)
  returning id into v_feedback_id;

  return v_feedback_id;
end;
$$;

revoke all on function public.submit_beta_feedback(text, smallint, text, text) from public, anon, service_role;
grant execute on function public.submit_beta_feedback(text, smallint, text, text) to authenticated;
