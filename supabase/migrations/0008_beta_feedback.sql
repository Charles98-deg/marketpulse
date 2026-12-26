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

drop policy if exists "Users can submit beta feedback" on public.beta_feedback;
create policy "Users can submit beta feedback"
  on public.beta_feedback for insert
  with check (auth.uid() = user_id);

grant insert on public.beta_feedback to authenticated;
