-- Огледко, настройки етап 4 (2026-12-07):
--   1) журнал на действията в агенцията (Pro) и в екипа на строителя (Build);
--   2) списък с входове по устройства и известие за вход от ново устройство (Telegram и телефон).

-- 1. Журнал ---------------------------------------------------------------------------
create table if not exists public.activity_log (
  id bigserial primary key,
  scope text not null check (scope in ('agency','dev')),
  scope_id uuid not null,            -- agency id или owner_id на строителя
  actor uuid,                        -- null = секретарят или системата
  entity text not null,              -- client, property, deal, showing, unit, reservation, dev_deal, payment
  entity_id text,
  action text not null check (action in ('add','edit','del')),
  label text,
  detail jsonb,                      -- {поле: [старо, ново]}
  project_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists activity_log_scope_idx on public.activity_log(scope, scope_id, created_at desc);
alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon;
revoke insert, update, delete on public.activity_log from authenticated;
grant select on public.activity_log to authenticated;
create or replace function public.activity_can(p_scope text, p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_scope
    when 'agency' then exists (select 1 from public.agency_members m where m.agency_id = p_id and m.user_id = (select auth.uid()) and m.role in ('owner','manager'))
    when 'dev' then p_id = (select auth.uid()) or exists (select 1 from public.dev_team t where t.owner_id = p_id and t.user_id = (select auth.uid()) and t.status = 'active' and t.role = 'head')
    else false end;
$$;
revoke all on function public.activity_can(text, uuid) from public, anon;
grant execute on function public.activity_can(text, uuid) to authenticated;
drop policy if exists "activity read" on public.activity_log;
create policy "activity read" on public.activity_log for select to authenticated using (public.activity_can(scope, scope_id));

-- Разлика по избраните полета
create or replace function private.act_diff(o jsonb, n jsonb, fields text[]) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(f, jsonb_build_array(o -> f, n -> f)), '{}'::jsonb)
  from unnest(fields) f where (o -> f) is distinct from (n -> f);
$$;

-- Pro: клиенти, имоти, сделки, огледи на членове на агенция
create or replace function private.log_agency() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb; o jsonb; ag uuid; d jsonb := null; act text; lbl text; ent text; f text[];
begin
  r := to_jsonb(coalesce(new, old)); o := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  select m.agency_id into ag from public.agency_members m where m.user_id = (r->>'owner_id')::uuid;
  if ag is null then return null; end if;
  ent := case tg_table_name when 'clients' then 'client' when 'properties' then 'property' when 'deals' then 'deal' else 'showing' end;
  f := case tg_table_name when 'clients' then array['stage','hot','owner_id','budget_max']
    when 'properties' then array['status','price','owner_id','contract_to']
    when 'deals' then array['stage','price','paid_at','owner_id']
    else array['status','starts_at','outcome'] end;
  act := case tg_op when 'INSERT' then 'add' when 'DELETE' then 'del' else 'edit' end;
  if tg_op = 'UPDATE' then
    d := private.act_diff(o, to_jsonb(new), f);
    if d = '{}'::jsonb then return null; end if;
  end if;
  lbl := case tg_table_name
    when 'clients' then r->>'name'
    when 'properties' then concat_ws(' · ', nullif(r->>'code',''), nullif(concat_ws(' ', r->>'type', r->>'district'),''), nullif(r->>'city',''))
    when 'deals' then (select c.name from public.clients c where c.id = (r->>'client_id')::uuid)
    else (select c.name from public.clients c where c.id = (r->>'client_id')::uuid) end;
  insert into public.activity_log(scope, scope_id, actor, entity, entity_id, action, label, detail)
    values ('agency', ag, auth.uid(), ent, r->>'id', act, left(lbl, 160), d);
  return null;
exception when others then return null;   -- журналът никога не спира записа
end $$;

do $$ declare t text; begin
  foreach t in array array['clients','properties','deals','showings'] loop
    execute format('drop trigger if exists act_log on public.%I', t);
    execute format('create trigger act_log after insert or update or delete on public.%I for each row execute function private.log_agency()', t);
  end loop;
end $$;

-- Build: обекти, резервации, сделки, плащания — само ако строителят има екип
create or replace function private.log_dev() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb; o jsonb; own uuid; d jsonb := null; act text; lbl text; ent text; f text[]; un text;
begin
  r := to_jsonb(coalesce(new, old)); o := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  select p.owner_id into own from public.dev_projects p where p.id = (r->>'project_id')::uuid;
  if own is null or not exists (select 1 from public.dev_team t where t.owner_id = own and t.status <> 'removed') then return null; end if;
  ent := case tg_table_name when 'dev_units' then 'unit' when 'dev_reservations' then 'reservation' when 'dev_deals' then 'dev_deal' else 'payment' end;
  f := case tg_table_name when 'dev_units' then array['status','price']
    when 'dev_reservations' then array['status','expires_at','deposit']
    when 'dev_deals' then array['stage','price','notary_on']
    else array['paid_on','paid_amount','amount'] end;
  act := case tg_op when 'INSERT' then 'add' when 'DELETE' then 'del' else 'edit' end;
  if tg_op = 'UPDATE' then
    d := private.act_diff(o, to_jsonb(new), f);
    if d = '{}'::jsonb then return null; end if;
  end if;
  un := (select u.num from public.dev_units u where u.id = coalesce((r->>'unit_id')::uuid, case when tg_table_name = 'dev_units' then (r->>'id')::uuid end));
  if tg_table_name = 'dev_payments' then un := (select u.num from public.dev_deals x join public.dev_units u on u.id = x.unit_id where x.id = (r->>'deal_id')::uuid); end if;
  lbl := case tg_table_name
    when 'dev_units' then un
    when 'dev_reservations' then concat_ws(' · ', un, r->>'client_name')
    when 'dev_deals' then concat_ws(' · ', un, r->>'buyer_name')
    else concat_ws(' · ', un, r->>'label') end;
  insert into public.activity_log(scope, scope_id, actor, entity, entity_id, action, label, detail, project_id)
    values ('dev', own, auth.uid(), ent, r->>'id', act, left(lbl, 160), d, (r->>'project_id')::uuid);
  return null;
exception when others then return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['dev_units','dev_reservations','dev_deals','dev_payments'] loop
    execute format('drop trigger if exists act_log on public.%I', t);
    execute format('create trigger act_log after insert or update or delete on public.%I for each row execute function private.log_dev()', t);
  end loop;
end $$;
revoke all on function private.log_agency(), private.log_dev(), private.act_diff(jsonb, jsonb, text[]) from public, anon, authenticated;

-- 2. Входове --------------------------------------------------------------------------
create table if not exists public.login_devices (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  dev text not null check (length(dev) between 8 and 64),   -- случаен ключ от localStorage на устройството
  name text check (length(name) <= 80),
  ua text check (length(ua) <= 400),
  app text check (app in ('pro','owner','build')),
  ip text check (length(ip) <= 64),
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  unique (user_id, dev)
);
alter table public.login_devices enable row level security;
revoke all on public.login_devices from anon;
revoke insert, update on public.login_devices from authenticated;
grant select, delete on public.login_devices to authenticated;
drop policy if exists "own devices" on public.login_devices;
create policy "own devices" on public.login_devices for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "own devices del" on public.login_devices;
create policy "own devices del" on public.login_devices for delete to authenticated using (user_id = (select auth.uid()));

-- Извиква се от кабинета веднъж на сесия. Ново устройство при вече познат профил → известие.
create or replace function public.login_seen(p_dev text, p_name text, p_ua text, p_app text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); ip text; known boolean; fresh boolean;
begin
  if me is null then raise exception 'not signed in'; end if;
  begin ip := split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1); exception when others then ip := null; end;
  ip := nullif(trim(ip), '');
  -- маскираме последната част: достатъчно, за да се познае мрежата, без да пазим точен адрес
  if ip ~ '^\d+\.\d+\.\d+\.\d+$' then ip := regexp_replace(ip, '\.\d+$', '.x');
  elsif ip like '%:%' then ip := array_to_string((string_to_array(ip, ':'))[1:3], ':') || ':…'; end if;
  known := exists (select 1 from public.login_devices where user_id = me);
  fresh := not exists (select 1 from public.login_devices where user_id = me and dev = p_dev);
  insert into public.login_devices(user_id, dev, name, ua, app, ip) values (me, left(p_dev, 64), left(p_name, 80), left(p_ua, 400), p_app, ip)
    on conflict (user_id, dev) do update set last_at = now(), name = excluded.name, ua = excluded.ua, app = excluded.app, ip = coalesce(excluded.ip, public.login_devices.ip);
  if fresh and known then
    insert into public.notify_outbox(owner_id, kind, text, url) values (me, 'login',
      'Нов вход в Огледко ' || case p_app when 'owner' then 'Owner' when 'build' then 'Build' else 'Pro' end || ': ' || coalesce(nullif(p_name, ''), 'ново устройство')
      || coalesce(' · IP ' || ip, '') || E'\nАко не сте вие, отворете „Вход и сигурност“ и натиснете „Изход от всички устройства“, после сменете паролата.',
      case p_app when 'owner' then '/owner/app/#safe' when 'build' then '/build/app/#safe' else '/app/#safe' end);
    perform public.notify_wake();
  end if;
  return jsonb_build_object('new', fresh and known);
end $$;
revoke all on function public.login_seen(text, text, text, text) from public, anon;
grant execute on function public.login_seen(text, text, text, text) to authenticated;
