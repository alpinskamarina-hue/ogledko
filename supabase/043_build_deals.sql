-- Огледко Build, шаг 5 (2026-12-05): сделка и график платежей.
-- Additive only. A reservation (or a free unit) becomes a deal: buyer, final price, preliminary contract date and a payment
-- schedule tied to construction acts (Акт 14/15/16) or to dates. The developer marks payments as paid; the unit moves to
-- «Договор», then to «Продаден» at the notary deed. Brokers and buyers do not read these tables (buyer cabinet comes in step 10).

create table if not exists public.dev_deals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  unit_id uuid not null references public.dev_units(id) on delete cascade,
  reservation_id uuid references public.dev_reservations(id) on delete set null,
  lead_id uuid references public.dev_leads(id) on delete set null,
  broker_id uuid references auth.users(id) on delete set null,          -- for commissions (step 6)
  buyer_name text not null check (length(buyer_name) between 1 and 120),
  buyer_phone text check (length(buyer_phone) <= 40),
  buyer_email text check (length(buyer_email) <= 120),
  buyer_country text check (length(buyer_country) <= 60),
  list_price numeric(12,0) check (list_price >= 0),                      -- unit price at the moment of the deal
  price numeric(12,0) not null check (price >= 0),                        -- final contract price, €
  prelim_on date,                                                         -- предварителен договор
  notary_on date,                                                         -- нотариален акт
  stage text not null default 'prelim' check (stage in ('prelim','notary','cancelled')),
  cancel_reason text check (length(cancel_reason) <= 300),
  note text check (length(note) <= 2000),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists dev_deals_one_open on public.dev_deals(unit_id) where stage <> 'cancelled';
create index if not exists dev_deals_project_idx on public.dev_deals(project_id, created_at desc);

create table if not exists public.dev_payments (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.dev_deals(id) on delete cascade,
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  sort int not null default 0,
  label text not null check (length(label) between 1 and 80),
  due_kind text not null default 'date' check (due_kind in ('deposit','contract','a14','a15','a16','date')),
  pct numeric(5,2) check (pct between 0 and 100),
  amount numeric(12,0) not null check (amount >= 0),
  due_on date,                                                            -- for 'date' (and as an override for acts)
  paid_on date,
  paid_amount numeric(12,0) check (paid_amount >= 0),
  note text check (length(note) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists dev_payments_deal_idx on public.dev_payments(deal_id, sort);
create index if not exists dev_payments_project_idx on public.dev_payments(project_id, paid_on);

alter table public.dev_deals enable row level security;
alter table public.dev_payments enable row level security;
drop policy if exists "dev deals own read" on public.dev_deals;
create policy "dev deals own read" on public.dev_deals for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev deals own update" on public.dev_deals;
create policy "dev deals own update" on public.dev_deals for update to authenticated using (public.dev_mine(project_id)) with check (public.dev_mine(project_id));
drop policy if exists "dev payments own read" on public.dev_payments;
create policy "dev payments own read" on public.dev_payments for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev payments own update" on public.dev_payments;
create policy "dev payments own update" on public.dev_payments for update to authenticated using (public.dev_mine(project_id)) with check (public.dev_mine(project_id));
revoke all on public.dev_deals, public.dev_payments from anon;
revoke insert, update, delete on public.dev_deals, public.dev_payments from authenticated;
grant select on public.dev_deals, public.dev_payments to authenticated;
grant update (buyer_name, buyer_phone, buyer_email, buyer_country, prelim_on, note, updated_at) on public.dev_deals to authenticated;
grant update (label, due_on, paid_on, paid_amount, note) on public.dev_payments to authenticated;

-- Create a deal from a reservation or straight from a free unit.
-- p_schedule: [{label, due_kind, pct, amount, due_on, paid_on, paid_amount}], amounts must add up to the price.
create or replace function public.dev_create_deal(p_unit uuid, p_reservation uuid, p_buyer jsonb, p_price numeric,
  p_prelim date, p_note text, p_schedule jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare u public.dev_units; r public.dev_reservations; d uuid; x jsonb; i int := 0; s numeric := 0;
begin
  select * into u from public.dev_units where id = p_unit for update;
  if u.id is null or not public.dev_mine(u.project_id) then raise exception 'Няма достъп'; end if;
  if u.status not in ('free','reserved','contract') then raise exception 'Обектът е продаден или скрит'; end if;
  if exists (select 1 from public.dev_deals where unit_id = u.id and stage <> 'cancelled') then raise exception 'За този обект вече има сделка'; end if;
  if coalesce(trim(p_buyer->>'name'), '') = '' then raise exception 'Посочете купувача'; end if;
  if p_price is null or p_price <= 0 then raise exception 'Посочете цената'; end if;
  if p_reservation is not null then
    select * into r from public.dev_reservations where id = p_reservation and unit_id = u.id;
    if r.id is null then raise exception 'Резервацията не е за този обект'; end if;
  elsif u.status = 'reserved' then
    select * into r from public.dev_reservations where unit_id = u.id and status = 'active';
  end if;
  if u.status = 'reserved' and (r.id is null or r.status <> 'active') then raise exception 'Обектът е резервиран за друг клиент'; end if;
  if jsonb_typeof(p_schedule) <> 'array' or jsonb_array_length(p_schedule) = 0 then raise exception 'Добавете поне едно плащане'; end if;
  select coalesce(sum((e->>'amount')::numeric), 0) into s from jsonb_array_elements(p_schedule) e;
  if abs(s - p_price) > 1 then raise exception 'Сумата на плащанията не е равна на цената'; end if;

  insert into public.dev_deals(project_id, unit_id, reservation_id, lead_id, broker_id, buyer_name, buyer_phone, buyer_email, buyer_country,
    list_price, price, prelim_on, note)
  values (u.project_id, u.id, r.id, r.lead_id, r.broker_id, left(trim(p_buyer->>'name'), 120), nullif(left(trim(coalesce(p_buyer->>'phone', '')), 40), ''),
    nullif(left(trim(coalesce(p_buyer->>'email', '')), 120), ''), nullif(left(trim(coalesce(p_buyer->>'country', '')), 60), ''),
    u.price, p_price, coalesce(p_prelim, current_date), nullif(left(trim(coalesce(p_note, '')), 2000), ''))
  returning id into d;

  for x in select * from jsonb_array_elements(p_schedule) loop
    insert into public.dev_payments(deal_id, project_id, sort, label, due_kind, pct, amount, due_on, paid_on, paid_amount)
    values (d, u.project_id, i, left(coalesce(nullif(trim(x->>'label'), ''), 'Плащане'), 80),
      case when x->>'due_kind' in ('deposit','contract','a14','a15','a16','date') then x->>'due_kind' else 'date' end,
      nullif(x->>'pct', '')::numeric, (x->>'amount')::numeric, nullif(x->>'due_on', '')::date,
      nullif(x->>'paid_on', '')::date, nullif(x->>'paid_amount', '')::numeric);
    i := i + 1;
  end loop;

  if r.id is not null and r.status = 'active' then
    update public.dev_reservations set status = 'converted', closed_at = now(), close_reason = 'Сделка' where id = r.id;
  end if;
  update public.dev_units set status = 'contract' where id = u.id and status <> 'contract';
  return d;
end $$;

-- Move a deal: 'notary' (unit → sold) or 'cancelled' (unit → free).
create or replace function public.dev_deal_stage(p_deal uuid, p_stage text, p_reason text default null, p_date date default null)
returns public.dev_deals
language plpgsql security definer set search_path = '' as $$
declare d public.dev_deals;
begin
  if p_stage not in ('notary','cancelled') then raise exception 'bad stage'; end if;
  select * into d from public.dev_deals where id = p_deal for update;
  if d.id is null or not public.dev_mine(d.project_id) then raise exception 'Няма достъп'; end if;
  if d.stage = 'cancelled' then raise exception 'Сделката е прекратена'; end if;
  if p_stage = 'notary' then
    update public.dev_deals set stage = 'notary', notary_on = coalesce(p_date, current_date), updated_at = now() where id = d.id returning * into d;
    perform set_config('ogledko.deal_sync', 'on', true);
    update public.dev_units set status = 'sold' where id = d.unit_id;
  else
    update public.dev_deals set stage = 'cancelled', cancel_reason = nullif(left(trim(coalesce(p_reason, '')), 300), ''), updated_at = now() where id = d.id returning * into d;
    perform set_config('ogledko.deal_sync', 'on', true);
    update public.dev_units set status = 'free' where id = d.unit_id and status in ('contract','sold');
  end if;
  perform set_config('ogledko.deal_sync', '', true);
  return d;
end $$;

-- If the unit's status is changed by hand to «Свободен», the open deal is cancelled the same way.
create or replace function public.dev_unit_deal_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('ogledko.deal_sync', true), '') = 'on' then return null; end if;
  if old.status in ('contract','sold') and new.status = 'free' then
    update public.dev_deals set stage = 'cancelled', cancel_reason = coalesce(cancel_reason, 'Статусът е сменен ръчно'), updated_at = now()
      where unit_id = new.id and stage <> 'cancelled';
  end if;
  return null;
end $$;
drop trigger if exists dev_units_deal_sync on public.dev_units;
create trigger dev_units_deal_sync after update of status on public.dev_units
  for each row execute function public.dev_unit_deal_sync();

revoke execute on function public.dev_create_deal(uuid, uuid, jsonb, numeric, date, text, jsonb) from public, anon;
revoke execute on function public.dev_deal_stage(uuid, text, text, date) from public, anon;
grant execute on function public.dev_create_deal(uuid, uuid, jsonb, numeric, date, text, jsonb) to authenticated;
grant execute on function public.dev_deal_stage(uuid, text, text, date) to authenticated;
