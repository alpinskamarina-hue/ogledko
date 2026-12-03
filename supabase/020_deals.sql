-- Stage 4 of the CRM plan: deals with stages, amounts and commission from both sides.
-- Additive only. Private to the broker: nothing here is read by public endpoints.

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  property_id uuid references public.properties(id) on delete set null,
  stage text not null default 'Оферта' check (stage in ('Оферта','Капаро','Предварителен договор','Кредит и документи','Нотариален акт','Комисиона получена','Провалена')),
  price numeric(12,0) check (price >= 0),
  deposit numeric(12,0) check (deposit >= 0),
  deposit_at date,
  prelim_at date,
  notary_at date,
  com_buyer_pct numeric(5,2) check (com_buyer_pct between 0 and 200),
  com_seller_pct numeric(5,2) check (com_seller_pct between 0 and 200),
  partner text,
  partner_pct numeric(5,2) check (partner_pct between 0 and 100),
  paid_at date,
  lost_reason text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists deals_owner_idx on public.deals(owner_id, updated_at desc);
create index if not exists deals_notary_idx on public.deals(owner_id, notary_at) where notary_at is not null;
alter table public.deals enable row level security;
drop policy if exists "own deals" on public.deals;
create policy "own deals" on public.deals for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id
    and (client_id is null or exists (select 1 from public.clients c where c.id = client_id and c.owner_id = (select auth.uid())))
    and (property_id is null or exists (select 1 from public.properties p where p.id = property_id and p.owner_id = (select auth.uid()))));
revoke all on public.deals from anon;
grant select, insert, update, delete on public.deals to authenticated;
drop trigger if exists deals_touch on public.deals;
create trigger deals_touch before update on public.deals
  for each row execute function public.touch_updated_at();

select count(*) as deals from public.deals;
