-- 072: Суперадмин, раздел Pro · Брокеры.
-- Только security-definer RPC (без широких RLS-политик для админа: Pro читает свои таблицы без фильтра по owner_id).
-- admin_pro(p_from, p_to)          — все брокеры со сводкой + события по дням за период
-- admin_pro_broker(uid, p_from, p_to) — карточка брокера: клиенты, объекты, показы, сделки, задачи, секретарь, входы, журнал
-- admin_pro_trial(uid, until)      — продлить пробный период / ранний доступ
-- Журнал действий (activity_log) теперь пишется и для брокеров без агентства (scope 'pro').

-- 1. Журнал для одиночных брокеров
alter table public.activity_log drop constraint if exists activity_log_scope_check;
alter table public.activity_log add constraint activity_log_scope_check check (scope in ('agency','dev','pro'));

create or replace function private.log_agency() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r jsonb; o jsonb; ag uuid; d jsonb := null; act text; lbl text; ent text; f text[]; sc text := 'agency'; uid uuid;
begin
  r := to_jsonb(coalesce(new, old)); o := case when tg_op = 'UPDATE' then to_jsonb(old) else null end;
  uid := (r->>'owner_id')::uuid;
  select m.agency_id into ag from public.agency_members m where m.user_id = uid;
  if ag is null then
    -- одиночный брокер: пишем в его собственный журнал (собственники и строители сюда не попадают)
    if not exists (select 1 from public.profiles p where p.id = uid and p.kind = 'broker') then return null; end if;
    sc := 'pro'; ag := uid;
  end if;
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
    values (sc, ag, auth.uid(), ent, r->>'id', act, left(lbl, 160), d);
  return null;
exception when others then return null;   -- журналът никога не спира записа
end $$;
revoke all on function private.log_agency() from public, anon, authenticated;

create or replace function public.activity_can(p_scope text, p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_scope
    when 'agency' then exists (select 1 from public.agency_members m where m.agency_id = p_id and m.user_id = (select auth.uid()) and m.role in ('owner','manager'))
    when 'dev' then p_id = (select auth.uid()) or exists (select 1 from public.dev_team t where t.owner_id = p_id and t.user_id = (select auth.uid()) and t.status = 'active' and t.role = 'head')
    when 'pro' then p_id = (select auth.uid())
    else false end;
$$;

-- 2. События брокеров (для статистики по дням)
create or replace function private.pro_events(p_from timestamptz, p_to timestamptz)
returns table (owner_id uuid, at timestamptz, k text)
language sql stable security definer set search_path = '' as $$
  with b as (select id from public.profiles where kind = 'broker')
  select c.owner_id, c.created_at, 'client' from public.clients c join b on b.id = c.owner_id where c.created_at >= p_from and c.created_at < p_to
  union all select x.owner_id, x.created_at, 'prop' from public.properties x join b on b.id = x.owner_id where x.created_at >= p_from and x.created_at < p_to
  union all select s.owner_id, s.created_at, 'showing' from public.showings s join b on b.id = s.owner_id where s.created_at >= p_from and s.created_at < p_to
  union all select s.owner_id, s.starts_at, 'showing_held' from public.showings s join b on b.id = s.owner_id where s.starts_at >= p_from and s.starts_at < p_to and s.status <> 'cancelled'
  union all select d.owner_id, d.created_at, 'deal' from public.deals d join b on b.id = d.owner_id where d.created_at >= p_from and d.created_at < p_to
  union all select d.owner_id, d.paid_at::timestamptz, 'paid' from public.deals d join b on b.id = d.owner_id where d.paid_at >= p_from::date and d.paid_at < p_to::date
  union all select t.owner_id, t.done_at, 'task' from public.client_tasks t join b on b.id = t.owner_id where t.done_at >= p_from and t.done_at < p_to
  union all select m.owner_id, m.created_at, case m.role when 'ai' then 'ai' when 'client' then 'in' else 'reply' end
    from public.messages m join b on b.id = m.owner_id where m.created_at >= p_from and m.created_at < p_to and m.role in ('ai','client','broker')
  union all select s.owner_id, s.created_at, 'sel' from public.selections s join b on b.id = s.owner_id where s.created_at >= p_from and s.created_at < p_to
  union all select v.owner_id, v.created_at, 'view' from public.property_views v join b on b.id = v.owner_id where v.created_at >= p_from and v.created_at < p_to
  union all select l.user_id, l.last_at, 'login' from public.login_devices l join b on b.id = l.user_id where l.last_at >= p_from and l.last_at < p_to and l.app = 'pro'
  union all select p.id, p.created_at, 'signup' from public.profiles p where p.kind = 'broker' and p.created_at >= p_from and p.created_at < p_to
$$;
revoke all on function private.pro_events(timestamptz, timestamptz) from public, anon, authenticated;

-- 3. Все брокеры + дни
create or replace function public.admin_pro(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare f timestamptz := p_from::timestamptz; t timestamptz := (p_to + 1)::timestamptz;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return jsonb_build_object(
    'brokers', coalesce((select jsonb_agg(x order by x->>'created_at' desc) from (
      select jsonb_build_object(
        'id', p.id, 'email', u.email, 'full_name', p.full_name, 'phone', p.phone, 'city', p.city, 'lang', p.lang, 'handle', p.handle,
        'agency', coalesce(a.name, p.agency), 'agency_id', a.id, 'role', m.role,
        'plan', p.plan, 'trial_ends_at', p.trial_ends_at, 'paid_until', p.paid_until, 'is_admin', p.is_admin,
        'created_at', p.created_at, 'last_sign_in_at', u.last_sign_in_at, 'blocked_at', p.blocked_at,
        'photo', p.photo_path is not null, 'about', p.about is not null and p.about <> '',
        'sec_on', coalesce(st.enabled, false), 'tg', st.notify_chat_id is not null,
        'clients', (select count(*) from public.clients c where c.owner_id = p.id),
        'hot', (select count(*) from public.clients c where c.owner_id = p.id and c.hot and c.stage not in ('Сделка','Отказ')),
        'stages', (select coalesce(jsonb_object_agg(stage, n), '{}'::jsonb) from (select c.stage, count(*) n from public.clients c where c.owner_id = p.id group by 1) s),
        'props', (select count(*) from public.properties x where x.owner_id = p.id),
        'props_active', (select count(*) from public.properties x where x.owner_id = p.id and x.status in ('Активен','Капаро')),
        'on_portal', (select count(*) from public.properties x where x.owner_id = p.id and x.on_portal),
        'showings', (select count(*) from public.showings s where s.owner_id = p.id),
        'showings_done', (select count(*) from public.showings s where s.owner_id = p.id and s.status = 'done'),
        'deals', (select count(*) from public.deals d where d.owner_id = p.id),
        'deals_open', (select count(*) from public.deals d where d.owner_id = p.id and d.paid_at is null and d.lost_reason is null),
        'deals_paid', (select count(*) from public.deals d where d.owner_id = p.id and d.paid_at is not null),
        'commission', (select coalesce(sum(d.price * (coalesce(d.com_buyer_pct,0) + coalesce(d.com_seller_pct,0)) / 100), 0) from public.deals d where d.owner_id = p.id and d.paid_at is not null),
        'tasks_overdue', (select count(*) from public.client_tasks k where k.owner_id = p.id and not k.done and k.due_at < now()),
        'convs', (select count(*) from public.conversations v where v.owner_id = p.id),
        'devices', (select count(*) from public.login_devices l where l.user_id = p.id),
        'ai_cost', (select coalesce(sum(a2.cost_usd), 0) from public.ai_usage a2 where a2.owner_id = p.id and a2.created_at >= f and a2.created_at < t),
        'first_client', (select min(c.created_at) from public.clients c where c.owner_id = p.id),
        'first_prop', (select min(x.created_at) from public.properties x where x.owner_id = p.id),
        'first_showing', (select min(s.created_at) from public.showings s where s.owner_id = p.id),
        'first_deal', (select min(d.created_at) from public.deals d where d.owner_id = p.id),
        'last_active', greatest(u.last_sign_in_at,
            (select max(l.last_at) from public.login_devices l where l.user_id = p.id),
            (select max(c.updated_at) from public.clients c where c.owner_id = p.id),
            (select max(x.updated_at) from public.properties x where x.owner_id = p.id),
            (select max(s.updated_at) from public.showings s where s.owner_id = p.id),
            (select max(d.updated_at) from public.deals d where d.owner_id = p.id)),
        -- активность за период по видам
        'ev', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (select e.k, count(*) n from private.pro_events(f, t) e where e.owner_id = p.id group by 1) s),
        'active_days', (select count(distinct (e.at at time zone 'Europe/Sofia')::date) from private.pro_events(f, t) e
                          where e.owner_id = p.id and e.k in ('client','prop','showing','deal','task','reply','sel','login'))
      ) as x
      from public.profiles p join auth.users u on u.id = p.id
      left join public.agency_members m on m.user_id = p.id
      left join public.agencies a on a.id = m.agency_id
      left join public.secretary_settings st on st.owner_id = p.id
      where p.kind = 'broker') q), '[]'::jsonb),
    'days', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'k', k, 'n', n, 'u', u) order by d, k) from (
      select (e.at at time zone 'Europe/Sofia')::date d, e.k, count(*) n, count(distinct e.owner_id) u from private.pro_events(f, t) e group by 1, 2) s), '[]'::jsonb),
    'active', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'u', u) order by d) from (
      select (e.at at time zone 'Europe/Sofia')::date d, count(distinct e.owner_id) u from private.pro_events(f, t) e
      where e.k in ('client','prop','showing','deal','task','reply','sel','login') group by 1) s), '[]'::jsonb),
    'hours', coalesce((select jsonb_agg(jsonb_build_object('h', h, 'k', k, 'n', n, 'u', u) order by h, k) from (
      select extract(hour from e.at at time zone 'Europe/Sofia')::int h, e.k, count(*) n, count(distinct e.owner_id) u from private.pro_events(f, t) e group by 1, 2) s), '[]'::jsonb),
    'ai_kinds', coalesce((select jsonb_object_agg(kind, c) from (select a.kind, round(sum(a.cost_usd)::numeric, 2) c from public.ai_usage a
      join public.profiles p on p.id = a.owner_id and p.kind = 'broker' where a.created_at >= f and a.created_at < t group by 1) s), '{}'::jsonb)
  );
end $$;

-- 4. Карточка брокера
create or replace function public.admin_pro_broker(uid uuid, p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare f timestamptz := p_from::timestamptz; t timestamptz := (p_to + 1)::timestamptz; ag uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select m.agency_id into ag from public.agency_members m where m.user_id = uid;
  return jsonb_build_object(
    'profile', (select jsonb_build_object('id', p.id, 'email', u.email, 'full_name', p.full_name, 'phone', p.phone, 'city', p.city, 'lang', p.lang,
        'handle', p.handle, 'agency', p.agency, 'plan', p.plan, 'trial_ends_at', p.trial_ends_at, 'paid_until', p.paid_until,
        'created_at', p.created_at, 'last_sign_in_at', u.last_sign_in_at, 'email_confirmed_at', u.email_confirmed_at,
        'blocked_at', p.blocked_at, 'blocked_reason', p.blocked_reason, 'is_admin', p.is_admin, 'helper', p.helper,
        'photo', p.photo_path is not null, 'about', p.about is not null and p.about <> '', 'langs', p.langs,
        'wa', p.wa is not null, 'viber', p.viber is not null, 'tg_pub', p.tg is not null,
        'com_buyer_pct', p.com_buyer_pct, 'com_seller_pct', p.com_seller_pct, 'away_from', p.away_from, 'away_to', p.away_to)
      from public.profiles p join auth.users u on u.id = p.id where p.id = uid),
    'agency', (select jsonb_build_object('id', a.id, 'name', a.name, 'role', m.role,
        'members', (select jsonb_agg(jsonb_build_object('name', pp.full_name, 'role', mm.role) order by mm.role) from public.agency_members mm join public.profiles pp on pp.id = mm.user_id where mm.agency_id = a.id))
      from public.agency_members m join public.agencies a on a.id = m.agency_id where m.user_id = uid),
    'sec', (select jsonb_build_object('enabled', s.enabled, 'tg', s.notify_chat_id is not null, 'sales_model', s.sales_model,
        'knowledge', (select count(*) from public.secretary_knowledge k where k.owner_id = uid)) from public.secretary_settings s where s.owner_id = uid),
    'clients', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'stage', c.stage, 'hot', c.hot, 'source', c.source,
        'lang', c.lang, 'created_at', c.created_at, 'updated_at', c.updated_at,
        'showings', (select count(*) from public.showings s where s.client_id = c.id)) order by c.updated_at desc)
      from (select * from public.clients where owner_id = uid order by updated_at desc limit 300) c), '[]'::jsonb),
    'props', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'code', x.code, 'type', x.type, 'rooms', x.rooms, 'district', x.district, 'city', x.city,
        'deal', x.deal, 'price', x.price, 'status', x.status, 'on_portal', x.on_portal, 'created_at', x.created_at, 'updated_at', x.updated_at,
        'mod_hidden_at', x.mod_hidden_at, 'share_token', x.share_token,
        'views', (select count(*) from public.property_views v where v.property_id = x.id),
        'views_period', (select count(*) from public.property_views v where v.property_id = x.id and v.created_at >= f and v.created_at < t)) order by x.updated_at desc)
      from (select * from public.properties where owner_id = uid order by updated_at desc limit 300) x), '[]'::jsonb),
    'showings', coalesce((select jsonb_agg(jsonb_build_object('starts_at', s.starts_at, 'status', s.status, 'outcome', s.outcome, 'place', s.place,
        'client', (select c.name from public.clients c where c.id = s.client_id), 'signed', s.signed_at is not null) order by s.starts_at desc)
      from (select * from public.showings where owner_id = uid order by starts_at desc limit 200) s), '[]'::jsonb),
    'deals', coalesce((select jsonb_agg(jsonb_build_object('stage', d.stage, 'price', d.price, 'com_buyer_pct', d.com_buyer_pct, 'com_seller_pct', d.com_seller_pct,
        'notary_at', d.notary_at, 'paid_at', d.paid_at, 'lost_reason', d.lost_reason, 'created_at', d.created_at, 'updated_at', d.updated_at,
        'client', (select c.name from public.clients c where c.id = d.client_id),
        'prop', (select concat_ws(' · ', x.code, x.type, x.district) from public.properties x where x.id = d.property_id)) order by d.updated_at desc)
      from public.deals d where d.owner_id = uid), '[]'::jsonb),
    'tasks', jsonb_build_object(
        'open', (select count(*) from public.client_tasks k where k.owner_id = uid and not k.done),
        'overdue', (select count(*) from public.client_tasks k where k.owner_id = uid and not k.done and k.due_at < now()),
        'done_period', (select count(*) from public.client_tasks k where k.owner_id = uid and k.done_at >= f and k.done_at < t)),
    'convs', coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'channel', v.channel, 'title', v.title, 'status', v.status, 'lang', v.lang, 'last_at', v.last_at,
        'client', (select c.name from public.clients c where c.id = v.client_id),
        'n', (select count(*) from public.messages m where m.conversation_id = v.id),
        'ai', (select count(*) from public.messages m where m.conversation_id = v.id and m.role = 'ai')) order by v.last_at desc)
      from (select * from public.conversations where owner_id = uid order by last_at desc limit 100) v), '[]'::jsonb),
    'ai', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'n', n, 'cost', c)) from (
        select a.kind, count(*) n, round(sum(a.cost_usd)::numeric, 3) c from public.ai_usage a where a.owner_id = uid and a.created_at >= f and a.created_at < t group by 1) s), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(jsonb_build_object('name', l.name, 'app', l.app, 'ip', l.ip, 'ua', l.ua, 'created_at', l.created_at, 'last_at', l.last_at) order by l.last_at desc)
      from public.login_devices l where l.user_id = uid), '[]'::jsonb),
    'days', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'k', k, 'n', n) order by d) from (
        select (e.at at time zone 'Europe/Sofia')::date d, e.k, count(*) n from private.pro_events(f, t) e where e.owner_id = uid group by 1, 2) s), '[]'::jsonb),
    'hours', coalesce((select jsonb_agg(jsonb_build_object('h', h, 'k', k, 'n', n) order by h) from (
        select extract(hour from e.at at time zone 'Europe/Sofia')::int h, e.k, count(*) n from private.pro_events(f, t) e where e.owner_id = uid group by 1, 2) s), '[]'::jsonb),
    'activity', coalesce((select jsonb_agg(jsonb_build_object('at', l.created_at, 'entity', l.entity, 'action', l.action, 'label', l.label, 'detail', l.detail,
        'by_me', l.actor = uid, 'by_ai', l.actor is null) order by l.created_at desc)
      from (select * from public.activity_log
            where ((scope = 'pro' and scope_id = uid) or (scope = 'agency' and scope_id = ag and (actor = uid or actor is null)))
              and created_at >= f and created_at < t order by created_at desc limit 300) l), '[]'::jsonb),
    'log', coalesce((select jsonb_agg(jsonb_build_object('at', l.created_at, 'action', l.action, 'details', l.details,
        'admin', (select full_name from public.profiles where id = l.admin_id)) order by l.created_at desc)
      from (select * from public.admin_log where target_id = uid order by created_at desc limit 50) l), '[]'::jsonb)
  );
end $$;

-- 5. Пробный период / ранний доступ
create or replace function public.admin_pro_trial(uid uuid, until timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare old timestamptz;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.profiles where id = uid and kind = 'broker') then raise exception 'only brokers'; end if;
  select trial_ends_at into old from public.profiles where id = uid;
  update public.profiles set trial_ends_at = until, updated_at = now() where id = uid;
  perform private.admin_note(uid, null, 'pro', 'trial', jsonb_build_object('from', old, 'to', until));
end $$;

do $$ declare f text; begin
  foreach f in array array['admin_pro(date,date)','admin_pro_broker(uuid,date,date)','admin_pro_trial(uuid,timestamptz)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

select 'admin_pro' as ok;
