-- One-time Supabase setup for Sidebook.
-- Uses the same Supabase project (and login) as the casebook, Daybook and Handstand Quest.
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists public.sidebook_state (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.sidebook_state enable row level security;
drop policy if exists "own sidebook state" on public.sidebook_state;
create policy "own sidebook state" on public.sidebook_state for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
