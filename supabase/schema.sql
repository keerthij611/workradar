-- Run once in the Supabase SQL Editor.
-- Also turn on: Authentication > Sign In / Providers > Allow anonymous sign-ins.
create table if not exists public.actions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id text not null check (char_length(item_id) <= 20),
  type text not null check (type in ('assign', 'done', 'snooze')),
  value text check (char_length(value) <= 40),
  created_at timestamptz not null default now()
);

alter table public.actions enable row level security;

-- Each visitor can see and change only their own rows.
create policy "own actions" on public.actions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, delete on public.actions to authenticated;
