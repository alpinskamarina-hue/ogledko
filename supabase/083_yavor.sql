-- 083: агент Явор (Штаб) ведёт каталог групп FB/TG по странам (одобрено 2026-12-20).
-- Явор сам ничего не включает: новые группы идут в кандидаты (found_by = 'yavor'), изменения правил, отказы и мёртвые группы —
-- в «Решить» (social_group_reviews), где админ жмёт «Принять» или «Оставить как есть».
-- Поиск по стране = строка social_group_scans с area = 'place:<id>' (city = ''), её повторяет тот же часовой cron, что и города.
-- Только добавляет. Повторный запуск безопасен.

insert into public.shtab_agents (key, name, role, on_, trust, daily_usd, review_hour, settings)
values ('yavor', 'Явор', 'Каталог групп', true, 'ask', 1.5, 10, '{"month_usd": 10, "rechecks_day": 6}'::jsonb)
on conflict (key) do nothing;

create table if not exists public.social_group_reviews (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.social_groups(id) on delete cascade,
  kind text not null check (kind in ('rules', 'rejects', 'dead')),
  proposal jsonb not null default '{}'::jsonb,  -- что поменять: broker_access, owner_access, rules_quote, rules_src, rules_conf, enabled
  note text,                                    -- почему, коротко по-русски
  status text not null default 'new' check (status in ('new', 'accepted', 'kept')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid
);
create unique index if not exists social_group_reviews_open_idx on public.social_group_reviews (group_id, kind) where status = 'new';
alter table public.social_group_reviews enable row level security;
drop policy if exists "reviews admin" on public.social_group_reviews;
create policy "reviews admin" on public.social_group_reviews for select to authenticated using (public.is_admin());

-- Открытые карточки «Решить» с данными группы (для /adm/groups/ и комнаты Явора).
create or replace function public.admin_group_reviews() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id, 'kind', r.kind, 'proposal', r.proposal, 'note', r.note, 'created_at', r.created_at,
      'group', jsonb_build_object('id', g.id, 'name', g.name, 'url', g.url, 'network', g.network, 'place_id', g.place_id, 'members', g.members,
        'broker_access', g.broker_access, 'owner_access', g.owner_access, 'rules_quote', g.rules_quote, 'enabled', g.enabled, 'alive', g.alive))
      order by r.created_at desc), '[]'::jsonb)
    from public.social_group_reviews r join public.social_groups g on g.id = r.group_id where r.status = 'new');
end $$;

-- «Принять» применяет предложение Явора; «Оставить» закрывает карточку. Оба продлевают проверку правил на 30 дней.
create or replace function public.admin_group_review_decide(p_id uuid, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.social_group_reviews; p jsonb;
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  select * into r from public.social_group_reviews where id = p_id and status = 'new' for update;
  if r.id is null then raise exception 'not found'; end if;
  p := r.proposal;
  if p_accept then
    update public.social_groups g set
      broker_access = case when p->>'broker_access' in ('ok','admin','no') then p->>'broker_access' else g.broker_access end,
      owner_access  = case when p->>'owner_access'  in ('ok','admin','no') then p->>'owner_access'  else g.owner_access end,
      rules_quote   = coalesce(nullif(p->>'rules_quote', ''), g.rules_quote),
      rules_src     = coalesce(nullif(p->>'rules_src', ''), g.rules_src),
      rules_conf    = case when p->>'rules_conf' in ('high','mid','low') then p->>'rules_conf' else g.rules_conf end,
      enabled       = coalesce((p->>'enabled')::boolean, g.enabled),
      rules_by      = case when r.kind = 'rules' then 'agent' else g.rules_by end,
      rules_at      = case when r.kind = 'rules' then now() else g.rules_at end,
      updated_at    = now()
    where g.id = r.group_id;
    -- старые поля, которые ещё читают выгрузки
    update public.social_groups g set
      who = case when g.broker_access = 'no' and g.owner_access <> 'no' then 'owners' else 'all' end,
      ads = case when g.broker_access = 'ok' or g.owner_access = 'ok' then 'ok' when g.broker_access = 'no' and g.owner_access = 'no' then 'no' else 'admin' end
    where g.id = r.group_id;
  end if;
  update public.social_groups set recheck_at = now() + interval '30 days' where id = r.group_id and (recheck_at is null or recheck_at < now() + interval '30 days');
  update public.social_group_reviews set status = case when p_accept then 'accepted' else 'kept' end, decided_at = now(), decided_by = auth.uid() where id = p_id;
  insert into public.admin_log (admin_id, service, action, details)
    values (auth.uid(), 'groups', case when p_accept then 'review_accept' else 'review_keep' end, jsonb_build_object('review', p_id, 'group', r.group_id, 'kind', r.kind));
  return jsonb_build_object('ok', true);
end $$;

-- Очередь поиска: страна (или город) в очередь, в работу, готово, или снять.
create or replace function public.admin_place_plan(p_id text, p_plan text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  if p_plan is not null and p_plan not in ('queued','searching','ready') then raise exception 'plan'; end if;
  update public.geo_places set plan = p_plan where id = p_id;
  insert into public.admin_log (admin_id, service, action, details) values (auth.uid(), 'groups', 'place_plan', jsonb_build_object('place', p_id, 'plan', p_plan));
end $$;

-- Комната Явора: страны с очередью и цифрами, поиски, «Решить», расходы.
create or replace function public.shtab_yavor_state() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return jsonb_build_object(
    'places', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name_ru, 'flag', p.flag, 'plan', p.plan, 'sort', p.sort,
        'groups',    (select count(*) from social_groups g where g.enabled and (g.place_id = p.id or g.place_id like p.id || '-%')),
        'broker_ok', (select count(*) from social_groups g where g.enabled and g.broker_access = 'ok' and (g.place_id = p.id or g.place_id like p.id || '-%')),
        'owner_ok',  (select count(*) from social_groups g where g.enabled and g.owner_access = 'ok' and (g.place_id = p.id or g.place_id like p.id || '-%')),
        'fb',        (select count(*) from social_groups g where g.enabled and g.network = 'fb' and (g.place_id = p.id or g.place_id like p.id || '-%')),
        'tg',        (select count(*) from social_groups g where g.enabled and g.network = 'tg' and (g.place_id = p.id or g.place_id like p.id || '-%')),
        'cand',      (select count(*) from social_group_candidates c where c.status = 'new' and (c.place_id = p.id or c.place_id like p.id || '-%')),
        'scans',     (select coalesce(jsonb_object_agg(s.network, jsonb_build_object('last_at', s.last_at, 'found', s.found, 'error', s.error, 'weekly', s.weekly)), '{}'::jsonb)
                        from social_group_scans s where s.area = 'place:' || p.id and s.city = ''))
        order by p.sort, p.name_ru), '[]'::jsonb) from geo_places p where p.kind = 'country'),
    'reviews', (select count(*) from social_group_reviews where status = 'new'),
    'reviews_by', (select coalesce(jsonb_object_agg(kind, n), '{}'::jsonb) from (select kind, count(*) n from social_group_reviews where status = 'new' group by kind) k),
    'cand', (select count(*) from social_group_candidates where status = 'new' and found_by = 'yavor'),
    'recheck_due', (select count(*) from social_groups where enabled and recheck_at < now()),
    'rechecked_30', (select count(*) from social_groups where rules_by = 'agent' and rules_at > now() - interval '30 days'),
    'month', (select coalesce(sum(cost_usd), 0) from ai_usage where kind like 'yavor%' and created_at >= date_trunc('month', now())),
    'month_groups', (select coalesce(sum(cost_usd), 0) from ai_usage where kind = 'groups' and created_at >= date_trunc('month', now())),
    'log', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]'::jsonb) from (
        (select jsonb_build_object('at', s.last_at, 'what', 'scan', 'place', substr(s.area, 7), 'network', s.network, 'found', s.found, 'error', s.error) x
           from social_group_scans s where s.area like 'place:%' and s.last_at is not null order by s.last_at desc limit 12)
        union all
        (select jsonb_build_object('at', r.created_at, 'what', r.kind, 'group', g.name, 'status', r.status) from social_group_reviews r join social_groups g on g.id = r.group_id order by r.created_at desc limit 12)
      ) t)
  );
end $$;

revoke all on function public.admin_group_reviews(), public.admin_group_review_decide(uuid, boolean), public.admin_place_plan(text, text), public.shtab_yavor_state() from public, anon;
grant execute on function public.admin_group_reviews(), public.admin_group_review_decide(uuid, boolean), public.admin_place_plan(text, text), public.shtab_yavor_state() to authenticated;

select key, name, on_, settings from public.shtab_agents where key = 'yavor';
