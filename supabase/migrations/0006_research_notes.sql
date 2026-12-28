create table if not exists public.research_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null references public.events(id) on delete cascade,
  title text not null default '',
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, event_id),
  constraint research_notes_title_length check (char_length(title) <= 160),
  constraint research_notes_body_length check (char_length(body) between 1 and 8000)
);

create index if not exists research_notes_event_idx
  on public.research_notes (event_id, updated_at desc);

alter table public.research_notes enable row level security;

drop policy if exists "Users can read own research notes" on public.research_notes;
create policy "Users can read own research notes"
  on public.research_notes for select
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create own research notes" on public.research_notes;
create policy "Users can create own research notes"
  on public.research_notes for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own research notes" on public.research_notes;
create policy "Users can update own research notes"
  on public.research_notes for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own research notes" on public.research_notes;
create policy "Users can delete own research notes"
  on public.research_notes for delete
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.research_notes to authenticated;
