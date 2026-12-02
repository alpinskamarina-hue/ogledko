-- Live property links: a public, unguessable token per property and a log of who opened the page.
-- Additive only. The public page reads and writes through the "telegram" edge function (service role),
-- so anon still has no direct access to properties or views.
alter table public.properties add column if not exists share_token text;
update public.properties
   set share_token = substr(md5(random()::text || clock_timestamp()::text || id::text), 1, 12)
 where share_token is null;
alter table public.properties
  alter column share_token set default substr(md5(random()::text || clock_timestamp()::text), 1, 12),
  alter column share_token set not null;
create unique index if not exists properties_share_token_idx on public.properties(share_token);

create table if not exists public.property_views (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  visitor text not null,
  lang text,
  seconds int not null default 0 check (seconds between 0 and 86400),
  created_at timestamptz not null default now()
);
create index if not exists property_views_prop_idx on public.property_views(property_id, created_at desc);
create index if not exists property_views_owner_idx on public.property_views(owner_id, created_at desc);
alter table public.property_views enable row level security;
drop policy if exists "own views" on public.property_views;
create policy "own views" on public.property_views for select to authenticated
  using ((select auth.uid()) = owner_id);
revoke all on public.property_views from anon;
grant select on public.property_views to authenticated;
