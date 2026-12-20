-- CRM за агенции, етап 3: чий е клиентът и как се пази базата.
-- • Закрепване: поетият клиент е на брокера hold_days дни (по подразбиране 60). Ако няма сделка дотогава,
--   отива в общия басейн на агенцията. Седем дни преди това брокерът получава напомняне.
-- • Дубли: същият телефон или email у колега в агенцията — показваме кой го води; клиентът е на първия.
-- • Предаване: ръководителят (или агент с право „клиенти“) предава клиенти на колега; при напускане —
--   всичко на брокера наведнъж (клиенти, отворени сделки, по желание и имотите).
-- • Обединяване на два записа за един човек; спор „този клиент е мой“ отива при ръководителя.

alter table public.agencies
  add column if not exists hold_days int not null default 60 check (hold_days between 0 and 365);
alter table public.clients
  add column if not exists hold_until timestamptz,
  add column if not exists hold_warned_at timestamptz;

create or replace function public.client_hold_days(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select a.hold_days from public.agency_members m join public.agencies a on a.id = m.agency_id where m.user_id = uid
$$;

-- Когато клиентът е поет или минава у друг брокер, срокът започва отначало.
create or replace function public.client_hold_set() returns trigger
language plpgsql security definer set search_path = '' as $$
declare d int;
begin
  if new.lead_state = 'taken' and (tg_op = 'INSERT' or old.lead_state is distinct from 'taken' or old.owner_id is distinct from new.owner_id) then
    d := public.client_hold_days(new.owner_id);
    new.hold_until := case when coalesce(d, 0) > 0 then now() + make_interval(days => d) end;
    new.hold_warned_at := null;
  end if;
  if new.lead_state = 'pool' then new.hold_until := null; end if;
  return new;
end $$;
drop trigger if exists clients_hold_set on public.clients;
drop trigger if exists clients_z_hold_set on public.clients;
create trigger clients_z_hold_set before insert or update on public.clients for each row execute function public.client_hold_set();

-- Стари клиенти в агенция: броим от последната промяна, но не по-малко от 30 дни отсега.
update public.clients c set hold_until = greatest(c.updated_at + make_interval(days => a.hold_days), now() + interval '30 days')
from public.agency_members m join public.agencies a on a.id = m.agency_id
where m.user_id = c.owner_id and a.hold_days > 0 and c.hold_until is null and coalesce(c.lead_state, 'taken') = 'taken';

-- Част от минутната проверка: изтеклите — в басейна; на 7 дни преди — напомняне.
create or replace function public.crm_hold_tick() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x record; out jsonb := '[]'::jsonb;
begin
  for x in
    select c.id, c.name, c.owner_id from public.clients c
    where c.hold_until < now() and coalesce(c.lead_state, 'taken') = 'taken' and c.stage not in ('Сделка','Отказ')
      and public.client_hold_days(c.owner_id) > 0
      and not exists (select 1 from public.deals d where d.client_id = c.id and d.stage <> 'Провалена')
    limit 200
  loop
    perform set_config('ogledko.owner_reason', 'hold', true);
    update public.clients set lead_state = 'pool', lead_at = now() where id = x.id;
    insert into public.client_events(client_id, owner_id, kind, meta)
      values (x.id, x.owner_id, 'lead', jsonb_build_object('act', 'pool', 'from', x.owner_id, 'reason', 'hold'));
    out := out || jsonb_build_object('client', x.id, 'name', x.name, 'from', x.owner_id, 'kind', 'hold_pool', 'agency', public.my_agency_of(x.owner_id));
  end loop;
  for x in
    update public.clients c set hold_warned_at = now()
    where c.hold_until between now() and now() + interval '7 days' and c.hold_warned_at is null
      and coalesce(c.lead_state, 'taken') = 'taken' and c.stage not in ('Сделка','Отказ')
      and not exists (select 1 from public.deals d where d.client_id = c.id and d.stage <> 'Провалена')
    returning c.id, c.name, c.owner_id, c.hold_until
  loop
    out := out || jsonb_build_object('client', x.id, 'name', x.name, 'to', x.owner_id, 'kind', 'hold_soon', 'until', x.hold_until);
  end loop;
  return out;
end $$;

-- Сделка по клиента: закрепването спира да тече (връща се, ако сделката се провали).
create or replace function public.deal_hold() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.client_id is not null and new.stage <> 'Провалена' then
    update public.clients set hold_until = null where id = new.client_id;
  elsif new.client_id is not null and new.stage = 'Провалена' and not exists (select 1 from public.deals d where d.client_id = new.client_id and d.id <> new.id and d.stage <> 'Провалена') then
    update public.clients set hold_until = now() + make_interval(days => greatest(coalesce(public.client_hold_days(owner_id), 0), 1)), hold_warned_at = null
      where id = new.client_id and coalesce(public.client_hold_days(owner_id), 0) > 0;
  end if;
  return null;
end $$;
drop trigger if exists deals_hold on public.deals;
create trigger deals_hold after insert or update of stage, client_id on public.deals for each row execute function public.deal_hold();

-- Дубли: същият телефон (последните 9 цифри) или email у мен или в агенцията.
create or replace function public.crm_norm_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select nullif(right(regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g'), 9), '')
$$;
create index if not exists clients_phone9_idx on public.clients (public.crm_norm_phone(phone));
create index if not exists clients_email_idx on public.clients (lower(email));

create or replace function public.crm_dups(p_phone text, p_email text, p_exclude uuid default null)
returns table(id uuid, name text, stage text, owner_id uuid, owner_name text, created_at timestamptz, visible boolean, mine boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, case when public.ag_can(c.owner_id, 'clients') or c.lead_state = 'pool' then c.name else left(c.name, 1) || '…' end,
         c.stage, c.owner_id, coalesce(p.full_name, ''), c.created_at,
         public.ag_can(c.owner_id, 'clients') or c.lead_state = 'pool', c.owner_id = auth.uid()
  from public.clients c left join public.profiles p on p.id = c.owner_id
  where auth.uid() is not null and (p_exclude is null or c.id <> p_exclude) and public.same_agency(c.owner_id)
    and ((public.crm_norm_phone(p_phone) is not null and length(public.crm_norm_phone(p_phone)) >= 7 and public.crm_norm_phone(c.phone) = public.crm_norm_phone(p_phone))
      or (nullif(trim(p_email), '') is not null and lower(c.email) = lower(trim(p_email))))
  order by c.created_at
  limit 10
$$;

-- „Този клиент е мой“: молба към ръководителя (вижда я във Входящи → Спорни).
create or replace function public.crm_claim(p_other uuid, p_mine uuid default null, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.clients c where c.id = p_other and public.same_agency(c.owner_id)) then raise exception 'not found'; end if;
  if exists (select 1 from public.client_events e where e.client_id = p_other and e.kind = 'claim' and e.owner_id = auth.uid() and not (e.meta ? 'done')) then return; end if;
  insert into public.client_events(client_id, owner_id, kind, body, meta)
  values (p_other, auth.uid(), 'claim', left(p_note, 500), jsonb_build_object('mine', p_mine));
end $$;

create or replace function public.crm_claim_close(p_event uuid, p_give boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.client_events; c public.clients;
begin
  select * into e from public.client_events where id = p_event and kind = 'claim';
  select * into c from public.clients where id = e.client_id;
  if e.id is null or not public.can_manage(c.owner_id) or not exists (select 1 from public.agency_members where user_id = auth.uid() and role in ('owner','manager')) then raise exception 'forbidden'; end if;
  update public.client_events set meta = meta || jsonb_build_object('done', case when p_give then 'given' else 'kept' end, 'by', auth.uid(), 'at', now()) where id = e.id;
  if p_give then perform public.crm_transfer(array[c.id], e.owner_id, 'claim'); end if;
end $$;

-- Предаване на клиенти на колега: собственикът на реда, ръководителят или агент с право „клиенти“.
create or replace function public.crm_transfer(p_ids uuid[], p_to uuid, p_reason text default 'manual') returns int
language plpgsql security definer set search_path = '' as $$
declare n int := 0; x public.clients;
begin
  if auth.uid() is null or not public.same_agency(p_to) or not exists (select 1 from public.agency_members where user_id = p_to) then raise exception 'not in agency'; end if;
  perform set_config('ogledko.owner_reason', coalesce(nullif(p_reason, ''), 'manual'), true);
  for x in select * from public.clients where id = any(p_ids) for update loop
    if x.owner_id = p_to then continue; end if;
    if not (public.ag_can(x.owner_id, 'clients') and public.same_agency(x.owner_id)) then raise exception 'forbidden'; end if;
    update public.clients set owner_id = p_to, lead_state = 'taken', taken_at = coalesce(taken_at, now()), lead_at = now() where id = x.id;
    update public.client_tasks set owner_id = p_to where client_id = x.id and not done;
    update public.showings set owner_id = p_to where client_id = x.id and status in ('planned','confirmed') and starts_at > now();
    update public.selections set owner_id = p_to where client_id = x.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Брокерът напуска: всичко негово при колега. Само собственик/мениджър на агенцията.
create or replace function public.crm_handover(p_from uuid, p_to uuid, p_props boolean default true) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare nc int; nd int := 0; np int := 0;
begin
  if not exists (select 1 from public.agency_members where user_id = auth.uid() and role in ('owner','manager'))
     or not public.can_manage(p_from) or not public.same_agency(p_to) or p_from = p_to then raise exception 'forbidden'; end if;
  nc := public.crm_transfer(array(select id from public.clients where owner_id = p_from and coalesce(lead_state, 'taken') <> 'pool'), p_to, 'handover');
  update public.deals set owner_id = p_to where owner_id = p_from and stage not in ('Комисиона получена','Провалена');
  get diagnostics nd = row_count;
  if p_props then
    update public.properties set owner_id = p_to where owner_id = p_from and status not in ('Продаден','Отдаден');
    get diagnostics np = row_count;
  end if;
  return jsonb_build_object('clients', nc, 'deals', nd, 'props', np);
end $$;

-- Два записа за един човек: всичко от p_drop минава при p_keep, празните полета се допълват.
create or replace function public.crm_merge(p_keep uuid, p_drop uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k public.clients; d public.clients;
begin
  select * into k from public.clients where id = p_keep;
  select * into d from public.clients where id = p_drop;
  if k.id is null or d.id is null or k.id = d.id or not public.ag_can(k.owner_id, 'clients') or not public.ag_can(d.owner_id, 'clients') then raise exception 'forbidden'; end if;
  update public.client_tasks set client_id = k.id where client_id = d.id;
  update public.showings set client_id = k.id where client_id = d.id;
  update public.offers set client_id = k.id where client_id = d.id;
  update public.selections set client_id = k.id where client_id = d.id;
  update public.deals set client_id = k.id where client_id = d.id;
  update public.conversations set client_id = k.id where client_id = d.id;
  update public.property_views set client_id = k.id where client_id = d.id;
  update public.client_events set client_id = k.id where client_id = d.id;
  update public.clients set
    phone = coalesce(nullif(k.phone, ''), d.phone), email = coalesce(nullif(k.email, ''), d.email),
    budget = coalesce(nullif(k.budget, ''), d.budget), interest = coalesce(nullif(k.interest, ''), d.interest),
    lang = coalesce(k.lang, d.lang), property_id = coalesce(k.property_id, d.property_id),
    hot = k.hot or d.hot,
    note = nullif(concat_ws(E'\n', nullif(k.note, ''), nullif(d.note, '')), '')
  where id = k.id;
  delete from public.clients where id = d.id;
  insert into public.client_events(client_id, owner_id, kind, meta)
  values (k.id, auth.uid(), 'merge', jsonb_build_object('name', d.name, 'phone', d.phone, 'owner', d.owner_id));
  return (select to_jsonb(x) from public.clients x where x.id = k.id);
end $$;

create or replace function public.crm_hold_save(p_days int) returns int
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and role in ('owner','manager');
  if aid is null then raise exception 'forbidden'; end if;
  update public.agencies set hold_days = least(greatest(coalesce(p_days, 60), 0), 365) where id = aid;
  return (select hold_days from public.agencies where id = aid);
end $$;

revoke all on function public.crm_hold_tick() from public, anon, authenticated;
grant execute on function public.crm_hold_tick() to service_role;
revoke all on function public.crm_dups(text, text, uuid), public.crm_claim(uuid, uuid, text), public.crm_claim_close(uuid, boolean),
  public.crm_transfer(uuid[], uuid, text), public.crm_handover(uuid, uuid, boolean), public.crm_merge(uuid, uuid), public.crm_hold_save(int),
  public.client_hold_days(uuid) from public, anon;
grant execute on function public.crm_dups(text, text, uuid), public.crm_claim(uuid, uuid, text), public.crm_claim_close(uuid, boolean),
  public.crm_transfer(uuid[], uuid, text), public.crm_handover(uuid, uuid, boolean), public.crm_merge(uuid, uuid), public.crm_hold_save(int),
  public.client_hold_days(uuid) to authenticated;

-- crm_route_get отдава и срока на закрепване.
create or replace function public.crm_route_get() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('route', a.route, 'hold_days', a.hold_days,
    'shift', (select jsonb_object_agg(x.user_id, x.on_shift) from public.agency_members x where x.agency_id = a.id))
  from public.agency_members m join public.agencies a on a.id = m.agency_id where m.user_id = auth.uid()
$$;

select count(*) filter (where hold_until is not null) as held from public.clients;
