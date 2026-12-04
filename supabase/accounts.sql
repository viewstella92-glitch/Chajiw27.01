-- Per-user online data. Run once (applied as migration "accounts_user_data").
-- A signed-in user (guest or member) can touch only the row whose user_id is
-- their own. The public (anon) key has no access at all.
create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_data_payload_is_object check (jsonb_typeof(payload) = 'object'),
  constraint user_data_payload_size check (pg_column_size(payload) <= 500000)
);

alter table public.user_data enable row level security;
revoke all on public.user_data from anon;

create policy "user reads own data" on public.user_data
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user inserts own data" on public.user_data
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user updates own data" on public.user_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user deletes own data" on public.user_data
  for delete to authenticated using ((select auth.uid()) = user_id);
