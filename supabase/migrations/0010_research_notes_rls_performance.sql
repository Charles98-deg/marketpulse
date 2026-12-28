-- Optimize auth helper evaluation in research note RLS policies.
-- Keep the user-ownership predicate while evaluating auth.uid() once per statement.
drop policy if exists "Users can read own research notes" on public.research_notes;
create policy "Users can read own research notes" on public.research_notes for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can create own research notes" on public.research_notes;
create policy "Users can create own research notes" on public.research_notes for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own research notes" on public.research_notes;
create policy "Users can update own research notes" on public.research_notes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own research notes" on public.research_notes;
create policy "Users can delete own research notes" on public.research_notes for delete to authenticated using ((select auth.uid()) = user_id);
