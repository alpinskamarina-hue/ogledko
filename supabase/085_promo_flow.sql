-- 085: new promotion flow (assets/og-promo.js, ds/mock-promo-flow.html).
-- properties.promo_aud: audiences a listing is shown to (city, bg, ru, exp, de, gb, fr, il…); null = Rada's default set.
-- group_asks: per user, the answer of a group admin where posting needs permission (broker_access/owner_access = 'admin').
-- Safe to run again.

alter table public.properties add column if not exists promo_aud text[];

create table if not exists public.group_asks (
  owner_id uuid not null default auth.uid(),
  group_id uuid not null references public.social_groups(id) on delete cascade,
  status text not null check (status in ('asked', 'allowed', 'refused')),
  at timestamptz not null default now(),
  primary key (owner_id, group_id)
);
alter table public.group_asks enable row level security;
drop policy if exists "own asks" on public.group_asks;
create policy "own asks" on public.group_asks for all to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid());
grant select, insert, update, delete on public.group_asks to authenticated;
create index if not exists group_asks_group on public.group_asks (group_id, status);
