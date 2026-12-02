-- Selections: several properties behind one public link, usually prepared for one client.
-- Additive only. The public page reads it through the "telegram" edge function (service role).
create table if not exists public.selections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete cascade,
  token text not null unique default substr(md5(random()::text || clock_timestamp()::text), 1, 12),
  title text,
  property_ids uuid[] not null default '{}' check (cardinality(property_ids) between 1 and 20),
  opens int not null default 0,
  last_open timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists selections_owner_idx on public.selections(owner_id, created_at desc);
create index if not exists selections_client_idx on public.selections(client_id);
alter table public.selections enable row level security;
drop policy if exists "own selections" on public.selections;
create policy "own selections" on public.selections for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
revoke all on public.selections from anon;
grant select, insert, update, delete on public.selections to authenticated;
