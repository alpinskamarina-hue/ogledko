-- Огледко Build, шаг 1 (2026-12-05): кабинет застройщика и шахматка.
-- Additive only. A developer is an ordinary account with profiles.kind = 'developer' and the pilot plan 'bpilot'.
-- Project → buildings (блокове) → units (обекти). Price history is kept by a trigger.
-- Later steps add reservations, partner brokers, deals and payments on top of dev_units.

-- 1. Account kind and plan
alter table public.profiles drop constraint if exists profiles_kind_check;
alter table public.profiles add constraint profiles_kind_check check (kind in ('broker','owner','developer'));
alter table public.profiles add column if not exists company text check (length(company) <= 120);
grant insert (company) on public.profiles to authenticated;
grant update (company) on public.profiles to authenticated;

alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check check (plan in ('free','start','sec','ag','ofree','oplus','bpilot'));

-- Owners and developers never get the broker trial. Developers start on the free pilot (no end date until billing exists).
create or replace function public.owner_profile_defaults() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind = 'owner' then
    new.plan := 'ofree'; new.trial_ends_at := null; new.paid_until := null; new.owner_early := false;
  elsif new.kind = 'developer' then
    new.plan := 'bpilot'; new.trial_ends_at := null; new.paid_until := null;
  end if;
  return new;
end $$;

-- 2. Projects
create table if not exists public.dev_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  city text check (length(city) <= 60),
  district text check (length(district) <= 80),
  address text check (length(address) <= 200),
  company text check (length(company) <= 120),           -- the developer's legal name shown to brokers
  stage text not null default 'permit' check (stage in ('permit','a14','a15','a16')),
  act14_on date, act15_on date, act16_on date,             -- done (past) or planned (future) dates
  pay_plan text check (length(pay_plan) <= 120),           -- «30 / 40 / 30»
  broker_pct numeric(4,2) check (broker_pct between 0 and 10),
  broker_bonus numeric(10,0) check (broker_bonus >= 0),
  note text check (length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dev_projects_owner_idx on public.dev_projects(owner_id, created_at);

-- 3. Buildings (блок / сграда)
create table if not exists public.dev_buildings (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  name text not null check (length(name) between 1 and 40),
  floors int not null default 1 check (floors between 1 and 80),
  entrances int not null default 1 check (entrances between 1 and 12),
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists dev_buildings_project_idx on public.dev_buildings(project_id, sort);

-- 4. Units (обекти): apartments, houses, shops, garages, parking, storage
create table if not exists public.dev_units (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  building_id uuid not null references public.dev_buildings(id) on delete cascade,
  entrance int not null default 1 check (entrance between 1 and 12),
  floor int not null default 1 check (floor between -5 and 80),
  num text not null check (length(num) between 1 and 20),
  kind text not null default '2' check (kind in ('st','2','3','4','mz','house','shop','office','garage','park','store')),
  area numeric(8,2) check (area >= 0),          -- застроена площ, м²
  common_area numeric(8,2) check (common_area >= 0),
  terrace numeric(8,2) check (terrace >= 0),
  exposure text check (length(exposure) <= 30), -- «юг», «изток-запад»
  sea_view boolean not null default false,
  price numeric(12,0) check (price >= 0),       -- €, с ДДС
  status text not null default 'free' check (status in ('free','reserved','contract','sold','hidden')),
  note text check (length(note) <= 1000),
  plan_path text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (building_id, num)
);
create index if not exists dev_units_project_idx on public.dev_units(project_id, building_id, floor desc, entrance, sort);

-- 5. Price history (written by the trigger, read by the owner)
create table if not exists public.dev_unit_prices (
  id bigint generated always as identity primary key,
  unit_id uuid not null references public.dev_units(id) on delete cascade,
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  price numeric(12,0),
  old_price numeric(12,0),
  changed_by uuid default auth.uid(),
  changed_at timestamptz not null default now()
);
create index if not exists dev_unit_prices_unit_idx on public.dev_unit_prices(unit_id, changed_at desc);

create or replace function public.dev_unit_price_log() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.price is not null then
      insert into public.dev_unit_prices(unit_id, project_id, price, old_price) values (new.id, new.project_id, new.price, null);
    end if;
  elsif new.price is distinct from old.price then
    insert into public.dev_unit_prices(unit_id, project_id, price, old_price) values (new.id, new.project_id, new.price, old.price);
  end if;
  return null;
end $$;
drop trigger if exists dev_units_price_log on public.dev_units;
create trigger dev_units_price_log after insert or update of price on public.dev_units
  for each row execute function public.dev_unit_price_log();

-- building_id and project_id must agree
create or replace function public.dev_unit_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.dev_buildings b where b.id = new.building_id and b.project_id = new.project_id) then
    raise exception 'Блокът не е от този проект';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists dev_units_guard on public.dev_units;
create trigger dev_units_guard before insert or update on public.dev_units
  for each row execute function public.dev_unit_guard();

-- 6. Access: the project owner (team roles come in a later step)
create or replace function public.dev_mine(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.dev_projects p where p.id = pid and p.owner_id = (select auth.uid()));
$$;

alter table public.dev_projects enable row level security;
alter table public.dev_buildings enable row level security;
alter table public.dev_units enable row level security;
alter table public.dev_unit_prices enable row level security;

drop policy if exists "dev projects own" on public.dev_projects;
create policy "dev projects own" on public.dev_projects for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid())
              and exists (select 1 from public.profiles pr where pr.id = (select auth.uid()) and pr.kind = 'developer'));
drop policy if exists "dev buildings own" on public.dev_buildings;
create policy "dev buildings own" on public.dev_buildings for all to authenticated
  using (public.dev_mine(project_id)) with check (public.dev_mine(project_id));
drop policy if exists "dev units own" on public.dev_units;
create policy "dev units own" on public.dev_units for all to authenticated
  using (public.dev_mine(project_id)) with check (public.dev_mine(project_id));
drop policy if exists "dev prices own" on public.dev_unit_prices;
create policy "dev prices own" on public.dev_unit_prices for select to authenticated
  using (public.dev_mine(project_id));

revoke all on public.dev_projects, public.dev_buildings, public.dev_units, public.dev_unit_prices from anon;
grant select, insert, update, delete on public.dev_projects, public.dev_buildings, public.dev_units to authenticated;
grant select on public.dev_unit_prices to authenticated;
revoke execute on function public.dev_mine(uuid) from anon;
