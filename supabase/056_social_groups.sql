-- 056: catalog of Facebook / Telegram / Viber / Instagram groups by region, owners' "I posted" marks, alo.bg consent.
-- Admin fills the catalog in /adm/groups/; owners see enabled groups of their city/area in /owner/app/.
create table if not exists public.social_groups (
  id uuid primary key default gen_random_uuid(),
  network text not null default 'fb' check (network in ('fb','mp','tg','vb','ig','other')),
  name text,
  url text not null,
  area text,              -- 'Варна и областта' | 'Северно крайбрежие' | 'Бургас и областта' | 'Вся България'
  city text,              -- optional: one city inside the area
  deal text not null default 'sr' check (deal in ('s','r','sr')),
  lang text not null default 'BG',
  members integer,
  rules text,
  own boolean not null default false,     -- our own channel/page (Ogledko posts automatically later)
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists social_groups_url_idx on public.social_groups (lower(url));
alter table public.social_groups enable row level security;
drop policy if exists "groups read" on public.social_groups;
create policy "groups read" on public.social_groups for select to authenticated using (enabled or public.is_admin());
drop policy if exists "groups admin" on public.social_groups;
create policy "groups admin" on public.social_groups for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.social_posts (
  property_id uuid not null references public.properties(id) on delete cascade,
  group_id uuid not null references public.social_groups(id) on delete cascade,
  owner_id uuid not null default auth.uid(),
  posted_at timestamptz not null default now(),
  primary key (property_id, group_id)
);
alter table public.social_posts enable row level security;
drop policy if exists "own posts" on public.social_posts;
create policy "own posts" on public.social_posts for all to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() and exists (select 1 from public.properties p where p.id = property_id and p.owner_id = auth.uid()));

-- alo.bg for owners: placed from Ogledko's company account only with the owner's consent.
alter table public.properties add column if not exists alo_consent_at timestamptz;
alter table public.properties add column if not exists alo_nodup boolean;

select (select count(*) from public.social_groups) as groups, (select count(*) from public.social_posts) as posts;
