-- Огледко Build, шаг 3 (2026-12-05): брокеры-партнёры и фиксация клиента.
-- Additive only. A broker (Огледко Pro) joins a project as a partner (by the invite link at once, from the catalogue
-- with the developer's approval unless auto-approve is on), sees the board without private notes, fixes a client
-- (one active fixation per phone per project: the first broker wins) and reserves a free unit for a fixed client.
-- Brokers never read dev_* tables directly: everything goes through security definer functions below.

alter table public.dev_projects
  add column if not exists broker_open boolean not null default false,                 -- visible in the Pro catalogue
  add column if not exists broker_auto boolean not null default true,                  -- catalogue joins approved at once
  add column if not exists fix_days int not null default 60 check (fix_days between 1 and 365),
  add column if not exists broker_res_hours int not null default 48 check (broker_res_hours between 1 and 720),
  add column if not exists join_code text unique default substr(md5(gen_random_uuid()::text), 1, 10);
update public.dev_projects set join_code = substr(md5(gen_random_uuid()::text), 1, 10) where join_code is null;

create table if not exists public.dev_partners (
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  broker_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','blocked')),
  via text not null default 'catalog' check (via in ('catalog','link')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  primary key (project_id, broker_id)
);
create index if not exists dev_partners_broker_idx on public.dev_partners(broker_id);

create table if not exists public.dev_leads (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  broker_id uuid not null references auth.users(id) on delete cascade,
  client_name text not null check (length(client_name) between 1 and 120),
  client_phone text not null check (length(client_phone) between 5 and 40),
  phone_key text not null,                                  -- digits only, last 9: one key for +359 88… and 088…
  client_email text check (length(client_email) <= 120),
  note text check (length(note) <= 1000),
  status text not null default 'fixed' check (status in ('fixed','duplicate','rejected','expired')),
  fixed_until timestamptz,
  reason text check (length(reason) <= 300),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists dev_leads_project_idx on public.dev_leads(project_id, created_at desc);
create index if not exists dev_leads_phone_idx on public.dev_leads(project_id, phone_key) where status = 'fixed';
create index if not exists dev_leads_broker_idx on public.dev_leads(broker_id, project_id);

alter table public.dev_reservations add column if not exists lead_id uuid references public.dev_leads(id) on delete set null;

alter table public.dev_partners enable row level security;
alter table public.dev_leads enable row level security;
drop policy if exists "dev partners owner" on public.dev_partners;
create policy "dev partners owner" on public.dev_partners for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev leads owner" on public.dev_leads;
create policy "dev leads owner" on public.dev_leads for select to authenticated using (public.dev_mine(project_id));
revoke all on public.dev_partners, public.dev_leads from anon;
grant select on public.dev_partners, public.dev_leads to authenticated;

create or replace function public.dev_phone_key(p text) returns text
language sql immutable set search_path = '' as $$ select right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 9) $$;

create or replace function public.dev_is_partner(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.dev_partners where project_id = pid and broker_id = (select auth.uid()) and status = 'approved');
$$;

create or replace function public.dev_expire_leads() returns void
language sql security definer set search_path = '' as $$
  update public.dev_leads set status = 'expired', decided_at = now() where status = 'fixed' and fixed_until <= now();
$$;

-- ---------- broker side ----------

-- Projects the broker partners with, plus open catalogue projects.
create or replace function public.dev_broker_projects() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.profiles where id = me and kind = 'broker') then raise exception 'Само за брокери'; end if;
  return coalesce((select jsonb_agg(x order by x->>'part' nulls last, x->>'name') from (
    select jsonb_build_object('id', p.id, 'name', p.name, 'city', p.city, 'district', p.district, 'company', p.company,
      'stage', p.stage, 'act16_on', p.act16_on, 'pay_plan', p.pay_plan, 'broker_pct', p.broker_pct, 'broker_bonus', p.broker_bonus,
      'part', pt.status,
      'free', (select count(*) from public.dev_units u where u.project_id = p.id and u.status = 'free'),
      'units', (select count(*) from public.dev_units u where u.project_id = p.id and u.status <> 'hidden'),
      'from', (select min(price) from public.dev_units u where u.project_id = p.id and u.status = 'free'),
      'mine', (select count(*) from public.dev_leads l where l.project_id = p.id and l.broker_id = me and l.status = 'fixed')) as x
    from public.dev_projects p
    left join public.dev_partners pt on pt.project_id = p.id and pt.broker_id = me
    where (p.broker_open or pt.broker_id is not null) and coalesce(pt.status, '') <> 'blocked'
  ) s), '[]'::jsonb);
end $$;

-- Join a project: by invite code (approved at once) or from the catalogue (approved if broker_auto).
create or replace function public.dev_broker_join(p_project uuid default null, p_code text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); p public.dev_projects; st text; v text;
begin
  if not exists (select 1 from public.profiles where id = me and kind = 'broker') then raise exception 'Само за брокери'; end if;
  if p_code is not null then select * into p from public.dev_projects where join_code = p_code; v := 'link';
  else select * into p from public.dev_projects where id = p_project and broker_open; v := 'catalog'; end if;
  if p.id is null then raise exception 'Проектът не е намерен'; end if;
  st := case when v = 'link' or p.broker_auto then 'approved' else 'pending' end;
  insert into public.dev_partners(project_id, broker_id, status, via, decided_at)
  values (p.id, me, st, v, case when st = 'approved' then now() end)
  on conflict (project_id, broker_id) do update
    set status = case when public.dev_partners.status = 'blocked' then 'blocked'
                      when excluded.status = 'approved' then 'approved' else public.dev_partners.status end,
        decided_at = coalesce(public.dev_partners.decided_at, excluded.decided_at);
  select status into st from public.dev_partners where project_id = p.id and broker_id = me;
  return jsonb_build_object('id', p.id, 'name', p.name, 'status', st);
end $$;

-- The board for a partner: project terms, buildings, units (no private notes, no hidden units), my clients and reservations.
create or replace function public.dev_broker_board(p_project uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not public.dev_is_partner(p_project) then raise exception 'Няма достъп'; end if;
  perform public.dev_expire_reservations();
  perform public.dev_expire_leads();
  return jsonb_build_object(
    'project', (select jsonb_build_object('id', p.id, 'name', p.name, 'city', p.city, 'district', p.district, 'address', p.address, 'company', p.company,
        'stage', p.stage, 'act14_on', p.act14_on, 'act15_on', p.act15_on, 'act16_on', p.act16_on, 'pay_plan', p.pay_plan,
        'broker_pct', p.broker_pct, 'broker_bonus', p.broker_bonus, 'fix_days', p.fix_days, 'broker_res_hours', p.broker_res_hours)
      from public.dev_projects p where p.id = p_project),
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'floors', b.floors, 'entrances', b.entrances) order by b.sort, b.created_at)
      from public.dev_buildings b where b.project_id = p_project), '[]'::jsonb),
    'units', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'building_id', u.building_id, 'entrance', u.entrance, 'floor', u.floor, 'num', u.num,
        'kind', u.kind, 'area', u.area, 'common_area', u.common_area, 'terrace', u.terrace, 'exposure', u.exposure, 'sea_view', u.sea_view,
        'price', u.price, 'status', u.status, 'sort', u.sort))
      from public.dev_units u where u.project_id = p_project and u.status <> 'hidden'), '[]'::jsonb),
    'leads', coalesce((select jsonb_agg(to_jsonb(l) - 'phone_key' order by l.created_at desc)
      from public.dev_leads l where l.project_id = p_project and l.broker_id = me), '[]'::jsonb),
    'reservations', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'unit_id', r.unit_id, 'client_name', r.client_name, 'lead_id', r.lead_id,
        'expires_at', r.expires_at, 'status', r.status, 'created_at', r.created_at, 'closed_at', r.closed_at) order by r.created_at desc)
      from public.dev_reservations r where r.project_id = p_project and r.broker_id = me and (r.status = 'active' or r.closed_at > now() - interval '60 days')), '[]'::jsonb)
  );
end $$;

-- Fix a client. The first broker with this phone keeps the client for fix_days; a later one gets «duplicate».
create or replace function public.dev_broker_fix(p_project uuid, p_name text, p_phone text, p_email text default null, p_note text default null)
returns public.dev_leads
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); k text := public.dev_phone_key(p_phone); l public.dev_leads; d int;
begin
  if not public.dev_is_partner(p_project) then raise exception 'Няма достъп'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Името на клиента е задължително'; end if;
  if length(k) < 7 then raise exception 'Телефонът не е верен'; end if;
  perform pg_advisory_xact_lock(hashtext(p_project::text || k));
  perform public.dev_expire_leads();
  select * into l from public.dev_leads where project_id = p_project and phone_key = k and status = 'fixed' limit 1;
  if l.id is not null and l.broker_id = me then return l; end if;
  select fix_days into d from public.dev_projects where id = p_project;
  insert into public.dev_leads(project_id, broker_id, client_name, client_phone, phone_key, client_email, note, status, fixed_until, reason)
  values (p_project, me, trim(p_name), trim(p_phone), k, nullif(trim(p_email), ''), nullif(trim(p_note), ''),
    case when l.id is null then 'fixed' else 'duplicate' end,
    case when l.id is null then now() + make_interval(days => d) end,
    case when l.id is null then null else 'Клиентът вече е фиксиран от друг брокер' end)
  returning * into l;
  return l;
end $$;

-- Reserve a free unit for one of my fixed clients (for the project's broker_res_hours).
create or replace function public.dev_broker_reserve(p_unit uuid, p_lead uuid) returns public.dev_reservations
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); u public.dev_units; l public.dev_leads; h int; r public.dev_reservations;
begin
  perform public.dev_expire_reservations();
  select * into u from public.dev_units where id = p_unit for update;
  if u.id is null or not public.dev_is_partner(u.project_id) then raise exception 'Няма достъп'; end if;
  select * into l from public.dev_leads where id = p_lead and broker_id = me and project_id = u.project_id and status = 'fixed' and fixed_until > now();
  if l.id is null then raise exception 'Първо фиксирайте клиента'; end if;
  if u.status <> 'free' then raise exception 'Обектът вече не е свободен'; end if;
  select broker_res_hours into h from public.dev_projects where id = u.project_id;
  insert into public.dev_reservations(project_id, unit_id, client_name, client_phone, client_email, source, broker_id, lead_id, expires_at, created_by)
  values (u.project_id, u.id, l.client_name, l.client_phone, l.client_email, 'broker', me, l.id, now() + make_interval(hours => h), me)
  returning * into r;
  update public.dev_units set status = 'reserved' where id = u.id;
  return r;
end $$;

-- A broker can release only his own active reservation.
create or replace function public.dev_broker_release(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.dev_reservations;
begin
  select * into r from public.dev_reservations where id = p_id and broker_id = auth.uid() and status = 'active' for update;
  if r.id is null then raise exception 'Резервацията вече не е активна'; end if;
  update public.dev_reservations set status = 'released', closed_at = now(), close_reason = 'Освободена от брокера' where id = r.id;
  update public.dev_units set status = 'free' where id = r.unit_id and status = 'reserved';
end $$;

-- ---------- developer side ----------

-- Partners (with broker contacts) and fixed clients of a project.
create or replace function public.dev_partner_state(p_project uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.dev_mine(p_project) then raise exception 'Няма достъп'; end if;
  perform public.dev_expire_leads();
  return jsonb_build_object(
    'partners', coalesce((select jsonb_agg(jsonb_build_object('broker_id', pt.broker_id, 'status', pt.status, 'via', pt.via, 'created_at', pt.created_at,
        'name', pr.full_name, 'agency', coalesce(ag.name, pr.agency), 'phone', pr.phone, 'email', coalesce(pr.email_pub, au.email), 'handle', pr.handle,
        'leads', (select count(*) from public.dev_leads l where l.project_id = p_project and l.broker_id = pt.broker_id and l.status = 'fixed'),
        'res', (select count(*) from public.dev_reservations r where r.project_id = p_project and r.broker_id = pt.broker_id and r.status = 'active'),
        'deals', (select count(*) from public.dev_reservations r where r.project_id = p_project and r.broker_id = pt.broker_id and r.status = 'converted'))
        order by pt.status desc, pt.created_at desc)
      from public.dev_partners pt
      join public.profiles pr on pr.id = pt.broker_id
      join auth.users au on au.id = pt.broker_id
      left join public.agency_members am on am.user_id = pt.broker_id
      left join public.agencies ag on ag.id = am.agency_id
      where pt.project_id = p_project), '[]'::jsonb),
    'leads', coalesce((select jsonb_agg((to_jsonb(l) - 'phone_key') || jsonb_build_object('broker_name', pr.full_name) order by l.created_at desc)
      from public.dev_leads l join public.profiles pr on pr.id = l.broker_id
      where l.project_id = p_project and (l.status = 'fixed' or l.created_at > now() - interval '120 days')), '[]'::jsonb)
  );
end $$;

create or replace function public.dev_partner_set(p_project uuid, p_broker uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.dev_mine(p_project) then raise exception 'Няма достъп'; end if;
  if p_status not in ('approved','blocked','pending') then raise exception 'bad status'; end if;
  update public.dev_partners set status = p_status, decided_at = now() where project_id = p_project and broker_id = p_broker;
end $$;

-- The developer can reject a fixation, give it back (re-fix), or extend it by N days.
create or replace function public.dev_lead_set(p_id uuid, p_action text, p_days int default null) returns public.dev_leads
language plpgsql security definer set search_path = '' as $$
declare l public.dev_leads; d int;
begin
  select * into l from public.dev_leads where id = p_id for update;
  if l.id is null or not public.dev_mine(l.project_id) then raise exception 'Няма достъп'; end if;
  if p_action = 'reject' then
    update public.dev_leads set status = 'rejected', decided_at = now(), reason = coalesce(reason, 'Отказана от строителя') where id = p_id returning * into l;
  elsif p_action = 'extend' then
    if l.status <> 'fixed' then raise exception 'Фиксацията не е активна'; end if;
    update public.dev_leads set fixed_until = greatest(fixed_until, now()) + make_interval(days => coalesce(p_days, 30)), decided_at = now() where id = p_id returning * into l;
  elsif p_action = 'fix' then
    if exists (select 1 from public.dev_leads x where x.project_id = l.project_id and x.phone_key = l.phone_key and x.status = 'fixed' and x.id <> l.id) then
      raise exception 'Клиентът вече е фиксиран от друг брокер';
    end if;
    select fix_days into d from public.dev_projects where id = l.project_id;
    update public.dev_leads set status = 'fixed', fixed_until = now() + make_interval(days => coalesce(p_days, d)), decided_at = now(), reason = null where id = p_id returning * into l;
  else raise exception 'bad action'; end if;
  return l;
end $$;

-- New invite code (the old link stops working)
create or replace function public.dev_new_join_code(p_project uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare c text := substr(md5(gen_random_uuid()::text), 1, 10);
begin
  if not public.dev_mine(p_project) then raise exception 'Няма достъп'; end if;
  update public.dev_projects set join_code = c where id = p_project;
  return c;
end $$;

do $$ declare f text; begin
  foreach f in array array['dev_phone_key(text)','dev_is_partner(uuid)','dev_expire_leads()','dev_broker_projects()','dev_broker_join(uuid,text)',
    'dev_broker_board(uuid)','dev_broker_fix(uuid,text,text,text,text)','dev_broker_reserve(uuid,uuid)','dev_broker_release(uuid)',
    'dev_partner_state(uuid)','dev_partner_set(uuid,uuid,text)','dev_lead_set(uuid,text,int)','dev_new_join_code(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
