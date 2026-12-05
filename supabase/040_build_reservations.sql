-- Огледко Build, шаг 2 (2026-12-05): бронь с таймером.
-- Additive only. One active reservation per unit (unique index), created and changed only through RPCs that lock the unit,
-- so two people cannot reserve the same apartment. Expired reservations are released every 5 minutes by pg_cron
-- (and also lazily by every RPC call). Step 3 adds reservations made by partner brokers on top of this table.

alter table public.dev_projects add column if not exists res_hours int not null default 72 check (res_hours between 1 and 720);

create table if not exists public.dev_reservations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  unit_id uuid not null references public.dev_units(id) on delete cascade,
  client_name text not null check (length(client_name) between 1 and 120),
  client_phone text check (length(client_phone) <= 40),
  client_email text check (length(client_email) <= 120),
  note text check (length(note) <= 1000),
  source text not null default 'team' check (source in ('team','broker')),   -- 'broker' is used from step 3
  broker_id uuid references auth.users(id) on delete set null,
  deposit numeric(12,0) check (deposit >= 0),                                 -- депозит за резервация, €
  expires_at timestamptz not null,
  extended int not null default 0,
  status text not null default 'active' check (status in ('active','expired','released','converted')),
  closed_at timestamptz,
  close_reason text check (length(close_reason) <= 300),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create unique index if not exists dev_reservations_one_active on public.dev_reservations(unit_id) where status = 'active';
create index if not exists dev_reservations_project_idx on public.dev_reservations(project_id, status, expires_at);
create index if not exists dev_reservations_expiry_idx on public.dev_reservations(expires_at) where status = 'active';

alter table public.dev_reservations enable row level security;
drop policy if exists "dev reservations own" on public.dev_reservations;
create policy "dev reservations own" on public.dev_reservations for select to authenticated
  using (public.dev_mine(project_id));
revoke all on public.dev_reservations from anon;
grant select on public.dev_reservations to authenticated;   -- writes only via the functions below

-- Release every overdue reservation and free its unit (if it is still marked reserved). Returns how many expired.
create or replace function public.dev_expire_reservations() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  with x as (
    update public.dev_reservations set status = 'expired', closed_at = now(), close_reason = 'Изтекъл срок'
    where status = 'active' and expires_at <= now()
    returning unit_id
  ), u as (
    update public.dev_units d set status = 'free' from x where d.id = x.unit_id and d.status = 'reserved' returning 1
  )
  select count(*) into n from x;
  return n;
end $$;

-- Reserve a free unit for a client for N hours (default: the project's res_hours).
create or replace function public.dev_reserve(p_unit uuid, p_name text, p_phone text default null, p_email text default null,
  p_note text default null, p_hours int default null, p_deposit numeric default null)
returns public.dev_reservations
language plpgsql security definer set search_path = '' as $$
declare u public.dev_units; h int; r public.dev_reservations;
begin
  perform public.dev_expire_reservations();
  select * into u from public.dev_units where id = p_unit for update;
  if u.id is null or not public.dev_mine(u.project_id) then raise exception 'Няма достъп'; end if;
  if u.status <> 'free' then raise exception 'Обектът вече не е свободен'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Името на клиента е задължително'; end if;
  select coalesce(p_hours, p.res_hours) into h from public.dev_projects p where p.id = u.project_id;
  if h < 1 or h > 720 then raise exception 'Срокът е от 1 час до 30 дни'; end if;
  insert into public.dev_reservations(project_id, unit_id, client_name, client_phone, client_email, note, deposit, expires_at)
  values (u.project_id, u.id, trim(p_name), nullif(trim(p_phone), ''), nullif(trim(p_email), ''), nullif(trim(p_note), ''), p_deposit, now() + make_interval(hours => h))
  returning * into r;
  update public.dev_units set status = 'reserved' where id = u.id;
  return r;
end $$;

-- Extend an active reservation by N hours (from now if it is about to end, otherwise from the current end).
create or replace function public.dev_extend_reservation(p_id uuid, p_hours int default 24)
returns public.dev_reservations
language plpgsql security definer set search_path = '' as $$
declare r public.dev_reservations;
begin
  perform public.dev_expire_reservations();
  select * into r from public.dev_reservations where id = p_id for update;
  if r.id is null or not public.dev_mine(r.project_id) then raise exception 'Няма достъп'; end if;
  if r.status <> 'active' then raise exception 'Резервацията вече не е активна'; end if;
  if p_hours < 1 or p_hours > 720 then raise exception 'Срокът е от 1 час до 30 дни'; end if;
  update public.dev_reservations set expires_at = greatest(expires_at, now()) + make_interval(hours => p_hours), extended = extended + 1
  where id = p_id returning * into r;
  return r;
end $$;

-- Close an active reservation: 'released' frees the unit, 'converted' moves it to a preliminary contract.
create or replace function public.dev_close_reservation(p_id uuid, p_result text, p_reason text default null)
returns public.dev_reservations
language plpgsql security definer set search_path = '' as $$
declare r public.dev_reservations;
begin
  if p_result not in ('released','converted') then raise exception 'bad result'; end if;
  select * into r from public.dev_reservations where id = p_id for update;
  if r.id is null or not public.dev_mine(r.project_id) then raise exception 'Няма достъп'; end if;
  if r.status <> 'active' then raise exception 'Резервацията вече не е активна'; end if;
  update public.dev_reservations set status = p_result, closed_at = now(), close_reason = nullif(trim(p_reason), '')
  where id = p_id returning * into r;
  update public.dev_units set status = case when p_result = 'converted' then 'contract' else 'free' end
  where id = r.unit_id and status = 'reserved';
  return r;
end $$;

-- If the unit's status is changed by hand away from «reserved», close its active reservation the same way.
create or replace function public.dev_unit_res_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'reserved' and new.status <> 'reserved' then
    update public.dev_reservations
      set status = case when new.status in ('contract','sold') then 'converted' else 'released' end,
          closed_at = now(), close_reason = coalesce(close_reason, 'Статусът е сменен ръчно')
      where unit_id = new.id and status = 'active';
  end if;
  return null;
end $$;
drop trigger if exists dev_units_res_sync on public.dev_units;
create trigger dev_units_res_sync after update of status on public.dev_units
  for each row execute function public.dev_unit_res_sync();

revoke execute on function public.dev_expire_reservations() from public, anon;
grant execute on function public.dev_expire_reservations() to authenticated;   -- harmless: the page calls it on load so timers are exact
revoke execute on function public.dev_reserve(uuid, text, text, text, text, int, numeric) from public, anon;
revoke execute on function public.dev_extend_reservation(uuid, int) from public, anon;
revoke execute on function public.dev_close_reservation(uuid, text, text) from public, anon;
grant execute on function public.dev_reserve(uuid, text, text, text, text, int, numeric) to authenticated;
grant execute on function public.dev_extend_reservation(uuid, int) to authenticated;
grant execute on function public.dev_close_reservation(uuid, text, text) to authenticated;

-- Every 5 minutes: expire overdue reservations
select cron.unschedule('ogledko-build-expire') where exists (select 1 from cron.job where jobname = 'ogledko-build-expire');
select cron.schedule('ogledko-build-expire', '*/5 * * * *', $cron$ select public.dev_expire_reservations(); $cron$);
