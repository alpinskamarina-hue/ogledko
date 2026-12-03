-- Stage 3 of the CRM plan: the property owner, the agreement with them, price history,
-- keys and "still on the market" checks. Additive only. These fields never leave the cabinet:
-- the live link, selections, the secretary and the portal feed read whitelisted columns.

alter table public.properties
  add column if not exists own_name text,
  add column if not exists own_phone text,
  add column if not exists own_lang text,
  add column if not exists contract text check (contract in ('Без договор','Неексклузивен','Ексклузивен')),
  add column if not exists contract_from date,
  add column if not exists contract_to date,
  add column if not exists commission_pct numeric(4,2) check (commission_pct between 0 and 20),
  add column if not exists own_price numeric(12,0) check (own_price >= 0),
  add column if not exists min_price numeric(12,0) check (min_price >= 0),
  add column if not exists keys text,
  add column if not exists checked_at timestamptz;

create index if not exists properties_contract_idx on public.properties(owner_id, contract_to) where contract_to is not null;

-- Every price change, so the broker can show the owner and buyers how the price moved.
create table if not exists public.property_prices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  old_price numeric(12,0),
  new_price numeric(12,0),
  created_at timestamptz not null default now()
);
create index if not exists property_prices_prop_idx on public.property_prices(property_id, created_at desc);
alter table public.property_prices enable row level security;
drop policy if exists "own prices" on public.property_prices;
create policy "own prices" on public.property_prices for select to authenticated
  using ((select auth.uid()) = owner_id);
revoke all on public.property_prices from anon;
grant select on public.property_prices to authenticated;

create or replace function public.log_price() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.price is distinct from old.price then
    insert into public.property_prices(owner_id, property_id, old_price, new_price)
    values (new.owner_id, new.id, old.price, new.price);
  end if;
  return new;
end $$;
revoke all on function public.log_price() from public, anon, authenticated;
drop trigger if exists properties_price_log on public.properties;
create trigger properties_price_log after update of price on public.properties
  for each row execute function public.log_price();

select count(*) as properties from public.properties;
