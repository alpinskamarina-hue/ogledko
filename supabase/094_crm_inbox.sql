-- CRM за агенции, етап 2: входящи заявки и разпределение по правила.
-- Заявка = клиент, когото сървърът (секретарят, портал, страница, жива връзка) е дал на брокер и брокерът
-- още не е поел. В агенция с включено разпределение: ако не поеме за agencies.route.sla минути, заявката
-- отива при следващия по правилата; ако никой не я поеме за route.pool минути от пристигането, отива
-- в общия басейн на агенцията, откъдето всеки брокер може да я вземе.

alter table public.clients
  add column if not exists lead_state text check (lead_state in ('new','taken','pool')), -- null = стар клиент, като поет
  add column if not exists lead_first_at timestamptz,   -- кога е пристигнала заявката
  add column if not exists lead_at timestamptz,         -- кога е дадена на сегашния брокер
  add column if not exists taken_at timestamptz,        -- кога брокерът я е поел
  add column if not exists lead_route boolean not null default false, -- минава по правилата на агенцията
  add column if not exists lead_tried uuid[] not null default '{}';   -- на кого вече е била дадена
create index if not exists clients_lead_idx on public.clients(lead_state, lead_at) where lead_state in ('new','pool');

-- route: {"on":true,"sla":15,"pool":30,"rules":[{"name":"…","when":"lang|sale|rent|any","langs":["DE"],"to":["uid",…]}]}
alter table public.agencies
  add column if not exists route jsonb not null default '{}'::jsonb;
alter table public.agencies drop constraint if exists agencies_lead_mode_check;
alter table public.agencies add constraint agencies_lead_mode_check check (lead_mode in ('lead','round','smart','rules'));
alter table public.agency_members
  add column if not exists on_shift boolean not null default true;

create or replace function public.my_agency_of(uid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select agency_id from public.agency_members where user_id = uid
$$;

-- Нов клиент от сървъра = заявка; клиент, въведен от брокера сам = поет.
create or replace function public.client_lead_init() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  if new.lead_state is null then
    if auth.uid() is null or auth.uid() <> new.owner_id then
      new.lead_state := 'new'; new.lead_first_at := now(); new.lead_at := now();
      select a.route into r from public.agency_members m join public.agencies a on a.id = m.agency_id where m.user_id = new.owner_id;
      new.lead_route := coalesce((r->>'on')::boolean, false);
      new.lead_tried := array[new.owner_id];
    else
      new.lead_state := 'taken'; new.taken_at := now();
    end if;
  end if;
  return new;
end $$;
drop trigger if exists clients_lead_init on public.clients;
create trigger clients_lead_init before insert on public.clients for each row execute function public.client_lead_init();

-- Брокерът е поел заявката и щом смени етапа ѝ или запише разговор/бележка.
create or replace function public.client_lead_touch() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.lead_state = 'new' and new.lead_state = 'new' and auth.uid() = new.owner_id and new.stage is distinct from old.stage then
    new.lead_state := 'taken'; new.taken_at := now();
  end if;
  return new;
end $$;
drop trigger if exists clients_lead_touch on public.clients;
create trigger clients_lead_touch before update on public.clients for each row execute function public.client_lead_touch();

create or replace function public.event_lead_touch() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind in ('call','note') then
    update public.clients set lead_state = 'taken', taken_at = now()
    where id = new.client_id and lead_state = 'new' and owner_id = new.owner_id;
  end if;
  return null;
end $$;
drop trigger if exists client_events_lead_touch on public.client_events;
create trigger client_events_lead_touch after insert on public.client_events for each row execute function public.event_lead_touch();

-- Общият басейн се вижда от всички в агенцията.
drop policy if exists "agency pool" on public.clients;
create policy "agency pool" on public.clients for select to authenticated
  using (lead_state = 'pool' and public.same_agency(owner_id));

-- Кой е следващият по правилата: първото правило, което пасва и има свободен брокер на смяна;
-- между няколко — този, който отдавна не е получавал заявка. Без пасващо правило — всеки на смяна.
create or replace function public.crm_route_pick(p_agency uuid, p_lang text, p_deal text, p_exclude uuid[])
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; rule jsonb; ok boolean; pick uuid; lg text := upper(coalesce(p_lang, ''));
begin
  select route into r from public.agencies where id = p_agency;
  for rule in select * from jsonb_array_elements(coalesce(r->'rules', '[]'::jsonb)) loop
    ok := case rule->>'when'
      when 'lang' then lg <> '' and exists (select 1 from jsonb_array_elements_text(coalesce(rule->'langs','[]'::jsonb)) x where upper(x) = lg)
      when 'sale' then p_deal = 'Продажба'
      when 'rent' then p_deal = 'Наем'
      else true end;
    if not ok then continue; end if;
    select m.user_id into pick from public.agency_members m
      where m.agency_id = p_agency and m.on_shift and not (m.user_id = any(coalesce(p_exclude, '{}')))
        and m.user_id::text in (select jsonb_array_elements_text(coalesce(rule->'to','[]'::jsonb)))
      order by (select max(c.lead_at) from public.clients c where c.owner_id = m.user_id) nulls first, m.joined_at
      limit 1;
    if pick is not null then return pick; end if;
  end loop;
  select m.user_id into pick from public.agency_members m
    where m.agency_id = p_agency and m.on_shift and not (m.user_id = any(coalesce(p_exclude, '{}')))
    order by (select max(c.lead_at) from public.clients c where c.owner_id = m.user_id) nulls first, m.joined_at
    limit 1;
  return pick;
end $$;

-- Дава заявката на следващия (или в басейна). Връща {client, to, kind:'pass'|'pool', from}.
create or replace function public.crm_lead_move(p_client uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.clients; ag uuid; r jsonb; nxt uuid; pool_min int;
begin
  select * into c from public.clients where id = p_client for update;
  if c.id is null or c.lead_state <> 'new' then return null; end if;
  ag := public.my_agency_of(c.owner_id);
  if ag is null then return null; end if;
  select route into r from public.agencies where id = ag;
  pool_min := greatest(coalesce((r->>'pool')::int, 30), 5);
  if now() - c.lead_first_at < make_interval(mins => pool_min) then
    nxt := public.crm_route_pick(ag, c.lang, c.want_deal, c.lead_tried || c.owner_id);
  end if;
  perform set_config('ogledko.owner_reason', p_reason, true);
  if nxt is not null then
    update public.clients set owner_id = nxt, lead_at = now(), lead_tried = array_append(lead_tried, nxt) where id = c.id;
    update public.client_tasks set owner_id = nxt where client_id = c.id and not done;
    update public.showings set owner_id = nxt where client_id = c.id and status in ('planned','confirmed') and starts_at > now();
    insert into public.client_events(client_id, owner_id, kind, meta)
      values (c.id, coalesce(auth.uid(), c.owner_id), 'lead', jsonb_build_object('act', 'pass', 'from', c.owner_id, 'to', nxt, 'reason', p_reason));
    return jsonb_build_object('client', c.id, 'name', c.name, 'to', nxt, 'from', c.owner_id, 'kind', 'pass', 'agency', ag);
  end if;
  update public.clients set lead_state = 'pool', lead_at = now() where id = c.id;
  insert into public.client_events(client_id, owner_id, kind, meta)
    values (c.id, coalesce(auth.uid(), c.owner_id), 'lead', jsonb_build_object('act', 'pool', 'from', c.owner_id, 'reason', p_reason));
  return jsonb_build_object('client', c.id, 'name', c.name, 'from', c.owner_id, 'kind', 'pool', 'agency', ag);
end $$;

-- Всяка минута (функцията telegram ?leads=1): непоетите след sla минути продължават нататък.
create or replace function public.crm_lead_tick() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x record; out jsonb := '[]'::jsonb; m jsonb;
begin
  for x in
    select c.id from public.clients c
      join public.agency_members am on am.user_id = c.owner_id
      join public.agencies a on a.id = am.agency_id
    where c.lead_state = 'new' and c.lead_route and coalesce((a.route->>'on')::boolean, false)
      and c.lead_at < now() - make_interval(mins => greatest(coalesce((a.route->>'sla')::int, 15), 1))
    order by c.lead_at limit 200
  loop
    m := public.crm_lead_move(x.id, 'sla');
    if m is not null then out := out || m; end if;
  end loop;
  return out;
end $$;

-- «Поемам»: своята нова заявка или чужда от басейна на агенцията.
create or replace function public.crm_take(p_client uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.clients;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into c from public.clients where id = p_client for update;
  if c.id is null then raise exception 'not found'; end if;
  if c.lead_state = 'new' and c.owner_id = auth.uid() then
    update public.clients set lead_state = 'taken', taken_at = now() where id = c.id;
  elsif c.lead_state = 'pool' and public.same_agency(c.owner_id) then
    perform set_config('ogledko.owner_reason', 'pool', true);
    update public.clients set owner_id = auth.uid(), lead_state = 'taken', taken_at = now(), lead_at = coalesce(lead_at, now()) where id = c.id;
    update public.client_tasks set owner_id = auth.uid() where client_id = c.id and not done;
    update public.showings set owner_id = auth.uid() where client_id = c.id and status in ('planned','confirmed') and starts_at > now();
  else
    raise exception 'taken';
  end if;
  return (select to_jsonb(x) from public.clients x where x.id = c.id);
end $$;

-- «Не мога»: веднага към следващия по правилата.
create or replace function public.crm_pass(p_client uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.clients;
begin
  select * into c from public.clients where id = p_client;
  if c.id is null or c.owner_id <> auth.uid() or c.lead_state <> 'new' then raise exception 'not yours'; end if;
  if public.my_agency_of(c.owner_id) is null then raise exception 'no agency'; end if;
  return public.crm_lead_move(c.id, 'pass');
end $$;

-- Ръководителят записва правилата и кой е на смяна.
create or replace function public.crm_route_save(p_route jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid; rr jsonb := '[]'::jsonb; x jsonb;
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and role in ('owner','manager');
  if aid is null then raise exception 'forbidden'; end if;
  for x in select * from jsonb_array_elements(coalesce(p_route->'rules', '[]'::jsonb)) loop
    rr := rr || jsonb_build_object(
      'name', left(coalesce(x->>'name', ''), 60),
      'when', case when x->>'when' in ('lang','sale','rent') then x->>'when' else 'any' end,
      'langs', coalesce((select jsonb_agg(upper(left(l, 3))) from jsonb_array_elements_text(coalesce(x->'langs','[]'::jsonb)) l), '[]'::jsonb),
      'to', coalesce((select jsonb_agg(t) from jsonb_array_elements_text(coalesce(x->'to','[]'::jsonb)) t
                      where exists (select 1 from public.agency_members m where m.agency_id = aid and m.user_id::text = t)), '[]'::jsonb));
  end loop;
  update public.agencies set route = jsonb_build_object(
      'on', coalesce((p_route->>'on')::boolean, false),
      'sla', least(greatest(coalesce((p_route->>'sla')::int, 15), 1), 240),
      'pool', least(greatest(coalesce((p_route->>'pool')::int, 30), 5), 1440),
      'rules', rr),
    lead_mode = case when coalesce((p_route->>'on')::boolean, false) then 'rules' when lead_mode = 'rules' then 'lead' else lead_mode end
  where id = aid;
  return (select route from public.agencies where id = aid);
end $$;

create or replace function public.crm_shift(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (p_user = auth.uid() or public.can_manage(p_user)) then raise exception 'forbidden'; end if;
  update public.agency_members set on_shift = p_on where user_id = p_user;
end $$;

revoke all on function public.crm_route_pick(uuid, text, text, uuid[]), public.crm_lead_move(uuid, text), public.crm_lead_tick() from public, anon, authenticated;
grant execute on function public.crm_route_pick(uuid, text, text, uuid[]), public.crm_lead_move(uuid, text), public.crm_lead_tick() to service_role;
revoke all on function public.crm_take(uuid), public.crm_pass(uuid), public.crm_route_save(jsonb), public.crm_shift(uuid, boolean), public.my_agency_of(uuid) from public, anon;
grant execute on function public.crm_take(uuid), public.crm_pass(uuid), public.crm_route_save(jsonb), public.crm_shift(uuid, boolean), public.my_agency_of(uuid) to authenticated;

-- agency_state: правилата и смяната (за ръководителя и за самия агент).
create or replace function public.crm_route_get() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('route', a.route, 'shift', (select jsonb_object_agg(x.user_id, x.on_shift) from public.agency_members x where x.agency_id = a.id))
  from public.agency_members m join public.agencies a on a.id = m.agency_id where m.user_id = auth.uid()
$$;
revoke all on function public.crm_route_get() from public, anon;
grant execute on function public.crm_route_get() to authenticated;

-- Всяка минута функцията проверява заявките.
select cron.unschedule('ogledko-leads') where exists (select 1 from cron.job where jobname = 'ogledko-leads');
select cron.schedule('ogledko-leads', '* * * * *', $cron$
  select net.http_post(
    url := 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?leads=1',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select value from private.app_config where key = 'cron')),
    body := '{}'::jsonb)
$cron$);

select count(*) filter (where lead_state is null) as old_clients from public.clients;
