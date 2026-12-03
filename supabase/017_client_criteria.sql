-- Stage 1 of the CRM plan: structured search criteria on clients and features on properties,
-- so the app can match clients to properties both ways. Additive only: old text fields stay.

alter table public.clients
  add column if not exists want_deal text check (want_deal in ('Продажба','Наем')),
  add column if not exists want_types text[] not null default '{}',
  add column if not exists want_city text,
  add column if not exists want_districts text[] not null default '{}',
  add column if not exists budget_min numeric(12,0) check (budget_min >= 0),
  add column if not exists budget_max numeric(12,0) check (budget_max >= 0),
  add column if not exists rooms_min int check (rooms_min between 0 and 50),
  add column if not exists rooms_max int check (rooms_max between 0 and 50),
  add column if not exists floor_not_first boolean not null default false,
  add column if not exists floor_not_last boolean not null default false,
  add column if not exists want_constr text[] not null default '{}',
  add column if not exists must text[] not null default '{}';

-- Features a buyer can require. "Обзаведен" is taken from properties.furniture, not stored here.
alter table public.properties
  add column if not exists features text[] not null default '{}';

-- Best-effort start: read features from the free-text "Особености" the broker already typed.
update public.properties p set features = array(
  select f from (values
    ('Паркинг',  p.extra ~* '(паркинг|паркомяст|гараж)'),
    ('Асансьор', p.extra ~* 'асансьор'),
    ('Морска гледка', p.extra ~* '(морск[аи] гледк|гледка към морето|изглед към морето)'),
    ('Ново строителство', p.extra ~* '(ново строителство|акт 16|акт 15|нова сграда)')
  ) v(f, ok) where ok)
where p.extra is not null and p.features = '{}';

-- Clients whose old "Бюджет" text holds one clear number get it as budget_max (e.g. "до €150 000", "150000").
update public.clients set budget_max = nullif(regexp_replace(budget, '[^0-9]', '', 'g'), '')::numeric
where budget_max is null and budget is not null
  and budget ~ '^[^0-9]*[0-9][0-9 .,]*[^0-9]*$'
  and length(regexp_replace(budget, '[^0-9]', '', 'g')) between 3 and 9;
-- "150 хил." / "150k" means thousands.
update public.clients set budget_max = budget_max * 1000
where budget_max is not null and budget_max < 5000 and budget ~* '(хил|k|к\y|тыс)';

-- Which properties each client has already been offered one by one (bulk send from a property, or the secretary).
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  channel text not null default 'whatsapp' check (channel in ('whatsapp','telegram','web','link')),
  created_at timestamptz not null default now()
);
create index if not exists offers_owner_idx on public.offers(owner_id, created_at desc);
create index if not exists offers_client_idx on public.offers(client_id);
alter table public.offers enable row level security;
drop policy if exists "own offers" on public.offers;
create policy "own offers" on public.offers for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id
    and exists (select 1 from public.clients c where c.id = client_id and c.owner_id = (select auth.uid()))
    and exists (select 1 from public.properties p where p.id = property_id and p.owner_id = (select auth.uid())));
revoke all on public.offers from anon;
grant select, insert, delete on public.offers to authenticated;

select (select count(*) from public.properties where features <> '{}') as props_with_features,
       (select count(*) from public.clients where budget_max is not null) as clients_with_budget;
