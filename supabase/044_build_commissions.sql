-- Огледко Build, шаг 6 (2026-12-05): комиссии брокерам.
-- Additive only. A deal that came from a partner broker gets a commission (project % of the contract price + bonus,
-- editable per deal). It becomes payable by the project rule: after the buyer's first payment, after 50 % paid, after
-- full payment or at the notary deed. The developer marks payouts; the broker sees his own commissions in Pro.

alter table public.dev_projects
  add column if not exists com_when text not null default 'first' check (com_when in ('first','half','full','notary'));

create table if not exists public.dev_commissions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  deal_id uuid not null unique references public.dev_deals(id) on delete cascade,
  broker_id uuid not null references auth.users(id) on delete cascade,
  base numeric(12,0) not null check (base >= 0),
  pct numeric(5,2) check (pct between 0 and 20),
  bonus numeric(10,0) not null default 0 check (bonus >= 0),
  amount numeric(12,0) not null check (amount >= 0),
  status text not null default 'accrued' check (status in ('accrued','paid','cancelled')),
  paid_on date,
  paid_ref text check (length(paid_ref) <= 80),        -- invoice / transfer number
  note text check (length(note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dev_commissions_project_idx on public.dev_commissions(project_id, status);
create index if not exists dev_commissions_broker_idx on public.dev_commissions(broker_id, status);
alter table public.dev_commissions enable row level security;
drop policy if exists "dev commissions own read" on public.dev_commissions;
create policy "dev commissions own read" on public.dev_commissions for select to authenticated using (public.dev_mine(project_id));
revoke all on public.dev_commissions from anon;
revoke insert, update, delete on public.dev_commissions from authenticated;
grant select on public.dev_commissions to authenticated;

-- Is the commission payable under the project rule?
create or replace function public.dev_com_due(p_deal uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p.com_when
    when 'notary' then d.stage = 'notary'
    when 'full' then coalesce((select sum(least(coalesce(y.paid_amount, 0), y.amount)) from public.dev_payments y where y.deal_id = d.id and y.paid_on is not null), 0) >= d.price
    when 'half' then coalesce((select sum(least(coalesce(y.paid_amount, 0), y.amount)) from public.dev_payments y where y.deal_id = d.id and y.paid_on is not null), 0) * 2 >= d.price
    else exists (select 1 from public.dev_payments y where y.deal_id = d.id and y.due_kind <> 'deposit' and y.paid_on is not null and coalesce(y.paid_amount, 0) > 0)
  end and d.stage <> 'cancelled'
  from public.dev_deals d join public.dev_projects p on p.id = d.project_id where d.id = p_deal
    and (public.dev_mine(d.project_id) or exists (select 1 from public.dev_commissions c where c.deal_id = d.id and c.broker_id = (select auth.uid())));
$$;

-- New deal from a broker → commission by project terms; cancelled deal → unpaid commission cancelled.
create or replace function public.dev_deal_com_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p public.dev_projects;
begin
  if tg_op = 'INSERT' then
    if new.broker_id is not null then
      select * into p from public.dev_projects where id = new.project_id;
      insert into public.dev_commissions(project_id, deal_id, broker_id, base, pct, bonus, amount)
      values (new.project_id, new.id, new.broker_id, new.price, p.broker_pct, coalesce(p.broker_bonus, 0),
        round(new.price * coalesce(p.broker_pct, 0) / 100) + coalesce(p.broker_bonus, 0))
      on conflict (deal_id) do nothing;
    end if;
  elsif new.stage = 'cancelled' and old.stage <> 'cancelled' then
    update public.dev_commissions set status = 'cancelled', updated_at = now() where deal_id = new.id and status = 'accrued';
  end if;
  return null;
end $$;
drop trigger if exists dev_deals_com_sync on public.dev_deals;
create trigger dev_deals_com_sync after insert or update of stage on public.dev_deals
  for each row execute function public.dev_deal_com_sync();

-- Backfill: deals that already came from brokers
insert into public.dev_commissions(project_id, deal_id, broker_id, base, pct, bonus, amount, status)
select d.project_id, d.id, d.broker_id, d.price, p.broker_pct, coalesce(p.broker_bonus, 0),
  round(d.price * coalesce(p.broker_pct, 0) / 100) + coalesce(p.broker_bonus, 0), case when d.stage = 'cancelled' then 'cancelled' else 'accrued' end
from public.dev_deals d join public.dev_projects p on p.id = d.project_id
where d.broker_id is not null
on conflict (deal_id) do nothing;

-- Developer: set or change the broker and terms of a deal's commission (broker must be a partner of the project).
create or replace function public.dev_com_set(p_deal uuid, p_broker uuid, p_pct numeric, p_bonus numeric, p_note text default null)
returns public.dev_commissions
language plpgsql security definer set search_path = '' as $$
declare d public.dev_deals; c public.dev_commissions;
begin
  select * into d from public.dev_deals where id = p_deal;
  if d.id is null or not public.dev_mine(d.project_id) then raise exception 'Няма достъп'; end if;
  if d.stage = 'cancelled' then raise exception 'Сделката е прекратена'; end if;
  if not exists (select 1 from public.dev_partners where project_id = d.project_id and broker_id = p_broker and status = 'approved') then
    raise exception 'Брокерът не е партньор на проекта'; end if;
  if exists (select 1 from public.dev_commissions where deal_id = d.id and status = 'paid' and broker_id <> p_broker) then
    raise exception 'Комисионната вече е изплатена'; end if;
  update public.dev_deals set broker_id = p_broker, updated_at = now() where id = d.id;
  insert into public.dev_commissions(project_id, deal_id, broker_id, base, pct, bonus, amount, note)
  values (d.project_id, d.id, p_broker, d.price, p_pct, coalesce(p_bonus, 0), round(d.price * coalesce(p_pct, 0) / 100) + coalesce(p_bonus, 0), nullif(left(trim(coalesce(p_note, '')), 300), ''))
  on conflict (deal_id) do update set broker_id = excluded.broker_id, base = excluded.base, pct = excluded.pct, bonus = excluded.bonus,
    amount = excluded.amount, note = coalesce(excluded.note, public.dev_commissions.note), updated_at = now()
    where public.dev_commissions.status <> 'paid'
  returning * into c;
  if c.id is null then raise exception 'Комисионната вече е изплатена'; end if;
  return c;
end $$;

-- Developer: mark paid / undo
create or replace function public.dev_com_pay(p_id uuid, p_paid boolean, p_date date default null, p_ref text default null)
returns public.dev_commissions
language plpgsql security definer set search_path = '' as $$
declare c public.dev_commissions;
begin
  select * into c from public.dev_commissions where id = p_id for update;
  if c.id is null or not public.dev_mine(c.project_id) then raise exception 'Няма достъп'; end if;
  if c.status = 'cancelled' then raise exception 'Сделката е прекратена'; end if;
  if p_paid then
    update public.dev_commissions set status = 'paid', paid_on = coalesce(p_date, current_date), paid_ref = nullif(left(trim(coalesce(p_ref, '')), 80), ''), updated_at = now()
      where id = p_id returning * into c;
  else
    update public.dev_commissions set status = 'accrued', paid_on = null, paid_ref = null, updated_at = now() where id = p_id returning * into c;
  end if;
  return c;
end $$;

-- Broker: my commissions across all developers (no buyer contacts, only the name the broker registered)
create or replace function public.dev_broker_commissions() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.profiles where id = me and kind = 'broker') then raise exception 'Само за брокери'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'project', p.name, 'company', p.company, 'unit', u.num, 'kind', u.kind,
      'buyer', d.buyer_name, 'price', c.base, 'pct', c.pct, 'bonus', c.bonus, 'amount', c.amount, 'status', c.status,
      'due', c.status = 'accrued' and public.dev_com_due(d.id), 'paid_on', c.paid_on, 'rule', p.com_when, 'deal_on', d.prelim_on,
      'paid_pct', case when d.price > 0 then round(coalesce((select sum(least(coalesce(y.paid_amount, 0), y.amount)) from public.dev_payments y where y.deal_id = d.id and y.paid_on is not null), 0) * 100 / d.price) else 0 end)
      order by c.created_at desc)
    from public.dev_commissions c join public.dev_deals d on d.id = c.deal_id join public.dev_projects p on p.id = c.project_id join public.dev_units u on u.id = d.unit_id
    where c.broker_id = me), '[]'::jsonb);
end $$;

revoke execute on function public.dev_com_due(uuid) from public, anon;
revoke execute on function public.dev_com_set(uuid, uuid, numeric, numeric, text) from public, anon;
revoke execute on function public.dev_com_pay(uuid, boolean, date, text) from public, anon;
revoke execute on function public.dev_broker_commissions() from public, anon;
grant execute on function public.dev_com_due(uuid) to authenticated;
grant execute on function public.dev_com_set(uuid, uuid, numeric, numeric, text) to authenticated;
grant execute on function public.dev_com_pay(uuid, boolean, date, text) to authenticated;
grant execute on function public.dev_broker_commissions() to authenticated;
