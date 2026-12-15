-- Штаб Огледко (ogledko.app/shtab/): команда ИИ-агентов владельца. Этап 1: Рада — обучение из базы, разговоры, ночной разбор, карточки «Решить».
-- Только добавляет. Таблицы закрыты для anon/authenticated: пишет функция telegram (service role), читает/меняет админ через RPC ниже.

create table if not exists public.shtab_agents (
  key text primary key,
  name text not null,
  role text not null default '',
  on_ boolean not null default true,
  trust text not null default 'ask' check (trust in ('ask', 'report')),   -- ask: новое ждёт «да»; report: сразу в работу и отчёт в «Решить»
  daily_usd numeric not null default 1.5,                                  -- лимит на собственную работу агента (разбор, сводки), не на ответы посетителям
  review_hour int not null default 21 check (review_hour between 0 and 23), -- по Софии
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.shtab_agents (key, name, role) values
  ('rada',   'Рада',   'Продажи и консультации'),
  ('stoyan', 'Стоян',  'Аналитик'),
  ('kalina', 'Калина', 'Статьи Наръчника'),
  ('velin',  'Велин',  'Реклама и соцсети')
on conflict (key) do nothing;
update public.shtab_agents set on_ = false where key in ('stoyan', 'kalina', 'velin') and settings = '{}'::jsonb;

-- Что Рада знает сверх зашитых фактов: факты, запреты, ответы на возражения, примеры хороших ответов.
create table if not exists public.rada_knowledge (
  id uuid primary key default gen_random_uuid(),
  scope text not null default 'all' check (scope in ('all', 'pro', 'owner', 'build', 'portal')),
  kind text not null default 'fact' check (kind in ('fact', 'ban', 'objection', 'example')),
  q text not null default '',
  a text not null,
  status text not null default 'active' check (status in ('active', 'pending', 'off')),
  source text not null default 'manual' check (source in ('manual', 'review', 'dialog')),
  chat_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rada_knowledge_scope_idx on public.rada_knowledge (status, scope);

-- Разговоры Рады с посетителями лендингов и портала: только текст, который человек сам написал, и ответы. Хранятся 90 дней.
create table if not exists public.rada_chats (
  id uuid primary key default gen_random_uuid(),
  page text not null check (page in ('pro', 'owner', 'build', 'portal')),
  v text not null,                       -- случайный id посетителя из браузера
  lang text,
  msgs jsonb not null default '[]'::jsonb, -- [{role:'user'|'ai', text, cta?}]
  turns int not null default 0,
  cta text,                              -- последняя кнопка, которую предложила Рада
  cta_click text,                        -- кнопка, которую посетитель нажал (signup, demo, plus…)
  flag text check (flag in ('error', 'good', 'lost', 'ok')),
  note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rada_chats_v_idx on public.rada_chats (page, v, updated_at desc);
create index if not exists rada_chats_time_idx on public.rada_chats (created_at desc);

-- Карточки «Решить»
create table if not exists public.shtab_decisions (
  id uuid primary key default gen_random_uuid(),
  agent text not null references public.shtab_agents(key),
  kind text not null default 'info' check (kind in ('knowledge', 'info', 'budget')),
  title text not null,
  body text not null default '',
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open', 'done', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists shtab_decisions_open_idx on public.shtab_decisions (status, created_at desc);

alter table public.shtab_agents enable row level security;
alter table public.rada_knowledge enable row level security;
alter table public.rada_chats enable row level security;
alter table public.shtab_decisions enable row level security;
revoke all on public.shtab_agents, public.rada_knowledge, public.rada_chats, public.shtab_decisions from anon, authenticated;

alter table public.admin_log drop constraint if exists admin_log_service_check;
alter table public.admin_log add constraint admin_log_service_check check (service in ('pro', 'owner', 'build', 'portal', 'groups', 'system', 'shtab'));

create or replace function public.shtab_guard() returns void language plpgsql security definer set search_path = public as $$
begin if not public.is_admin() then raise exception 'forbidden'; end if; end $$;

-- Главный экран: регистрации, разговоры Рады, расходы ИИ, команда, карточки.
create or replace function public.shtab_overview() returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.shtab_guard();
  select jsonb_build_object(
    'reg', (select jsonb_object_agg(k, jsonb_build_object(
        'now',  (select count(*) from profiles where kind = k and created_at >= now() - interval '7 days'),
        'prev', (select count(*) from profiles where kind = k and created_at >= now() - interval '14 days' and created_at < now() - interval '7 days')))
      from unnest(array['broker', 'owner', 'developer']) k),
    'chats', (select jsonb_build_object(
        'now',    count(*) filter (where created_at >= now() - interval '7 days'),
        'prev',   count(*) filter (where created_at >= now() - interval '14 days' and created_at < now() - interval '7 days'),
        'click',  count(*) filter (where created_at >= now() - interval '7 days' and cta_click is not null),
        'clickp', count(*) filter (where created_at >= now() - interval '14 days' and created_at < now() - interval '7 days' and cta_click is not null),
        'today',  count(*) filter (where created_at >= date_trunc('day', now() at time zone 'Europe/Sofia') at time zone 'Europe/Sofia'))
      from rada_chats),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('d', d::date, 'n', (select count(*) from rada_chats c where (c.created_at at time zone 'Europe/Sofia')::date = d::date),
        'c', (select count(*) from rada_chats c where (c.created_at at time zone 'Europe/Sofia')::date = d::date and c.cta_click is not null)) order by d), '[]')
      from generate_series((now() at time zone 'Europe/Sofia')::date - 29, (now() at time zone 'Europe/Sofia')::date, interval '1 day') d),
    'ai', (select jsonb_build_object(
        'month', coalesce(sum(cost_usd) filter (where created_at >= date_trunc('month', now())), 0),
        'rada',  coalesce(sum(cost_usd) filter (where created_at >= date_trunc('month', now()) and kind in ('landing', 'owner_landing', 'build_landing', 'portal', 'portal_chat', 'demo', 'build_rada')), 0),
        'rada_coach', coalesce(sum(cost_usd) filter (where created_at >= date_trunc('month', now()) and kind like 'shtab%'), 0),
        'users', coalesce(sum(cost_usd) filter (where created_at >= date_trunc('month', now()) and owner_id is not null), 0),
        'today', coalesce(sum(cost_usd) filter (where created_at >= now() - interval '1 day'), 0))
      from ai_usage),
    'agents', (select coalesce(jsonb_agg(to_jsonb(a) order by array_position(array['rada', 'stoyan', 'kalina', 'velin'], a.key)), '[]') from shtab_agents a),
    'decisions', (select coalesce(jsonb_agg(to_jsonb(d) order by d.created_at desc), '[]') from (select * from shtab_decisions where status = 'open' order by created_at desc limit 50) d),
    'pending', (select count(*) from rada_knowledge where status = 'pending')
  ) into r;
  return r;
end $$;

-- Воронка Рады за период по страницам
create or replace function public.shtab_rada_stats(p_days int default 7) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return (select coalesce(jsonb_object_agg(page, x), '{}') from (
    select page, jsonb_build_object('chats', count(*), 'deep', count(*) filter (where turns >= 3), 'click', count(*) filter (where cta_click is not null),
      'signup', count(*) filter (where cta_click in ('signup', 'plus')), 'errors', count(*) filter (where flag = 'error')) x
    from rada_chats where created_at >= now() - make_interval(days => greatest(1, least(p_days, 3650))) group by page) t);
end $$;

create or replace function public.shtab_know_list() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return (select coalesce(jsonb_agg(to_jsonb(k) order by (k.status = 'pending') desc, k.updated_at desc), '[]') from rada_knowledge k where k.status <> 'off');
end $$;

create or replace function public.shtab_know_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r rada_knowledge; i uuid := nullif(p->>'id', '')::uuid;
begin
  perform public.shtab_guard();
  if coalesce(trim(p->>'a'), '') = '' then raise exception 'empty'; end if;
  if i is null then
    insert into rada_knowledge (scope, kind, q, a, status, source, chat_id)
    values (coalesce(p->>'scope', 'all'), coalesce(p->>'kind', 'fact'), left(coalesce(p->>'q', ''), 500), left(p->>'a', 3000), coalesce(p->>'status', 'active'),
            coalesce(p->>'source', 'manual'), nullif(p->>'chat_id', '')::uuid)
    returning * into r;
  else
    update rada_knowledge set scope = coalesce(p->>'scope', scope), kind = coalesce(p->>'kind', kind), q = left(coalesce(p->>'q', q), 500), a = left(p->>'a', 3000),
      status = coalesce(p->>'status', status), updated_at = now() where id = i returning * into r;
  end if;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'rada_know', jsonb_build_object('id', r.id, 'kind', r.kind, 'scope', r.scope));
  return to_jsonb(r);
end $$;

create or replace function public.shtab_know_del(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  update rada_knowledge set status = 'off', updated_at = now() where id = p_id;
  update shtab_decisions set status = 'rejected', decided_at = now() where status = 'open' and payload->>'kid' = p_id::text;
end $$;

create or replace function public.shtab_chats(p_page text default null, p_flag text default null, p_limit int default 60) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return (select coalesce(jsonb_agg(to_jsonb(c) order by c.updated_at desc), '[]') from (
    select * from rada_chats where (p_page is null or page = p_page)
      and (p_flag is null or (p_flag = 'click' and cta_click is not null) or flag = p_flag)
    order by updated_at desc limit least(greatest(p_limit, 1), 300)) c);
end $$;

create or replace function public.shtab_chat_flag(p_id uuid, p_flag text, p_note text default null) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  update rada_chats set flag = nullif(p_flag, ''), note = coalesce(p_note, note) where id = p_id;
end $$;

-- «Да / Нет» на карточке. Для knowledge: «да» включает знание (можно с поправленным текстом), «нет» выключает.
create or replace function public.shtab_decide(p_id uuid, p_ok boolean, p_text text default null) returns void language plpgsql security definer set search_path = public as $$
declare d shtab_decisions;
begin
  perform public.shtab_guard();
  select * into d from shtab_decisions where id = p_id for update;
  if d.id is null then raise exception 'not found'; end if;
  if d.kind = 'knowledge' and d.payload ? 'kid' then
    update rada_knowledge set status = case when p_ok then 'active' else 'off' end,
      a = case when p_ok and coalesce(trim(p_text), '') <> '' then left(p_text, 3000) else a end, updated_at = now()
    where id = (d.payload->>'kid')::uuid;
  end if;
  update shtab_decisions set status = case when p_ok then 'done' else 'rejected' end, decided_at = now() where id = p_id;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', case when p_ok then 'decide_yes' else 'decide_no' end, jsonb_build_object('id', p_id, 'title', d.title));
end $$;

create or replace function public.shtab_agent_set(p_key text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r shtab_agents;
begin
  perform public.shtab_guard();
  update shtab_agents set
    on_ = coalesce((p->>'on_')::boolean, on_),
    trust = coalesce(p->>'trust', trust),
    daily_usd = coalesce((p->>'daily_usd')::numeric, daily_usd),
    review_hour = coalesce((p->>'review_hour')::int, review_hour),
    updated_at = now()
  where key = p_key returning * into r;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'agent_set', jsonb_build_object('key', p_key) || p);
  return to_jsonb(r);
end $$;

revoke all on function public.shtab_guard(), public.shtab_overview(), public.shtab_rada_stats(int), public.shtab_know_list(), public.shtab_know_save(jsonb),
  public.shtab_know_del(uuid), public.shtab_chats(text, text, int), public.shtab_chat_flag(uuid, text, text), public.shtab_decide(uuid, boolean, text),
  public.shtab_agent_set(text, jsonb) from public, anon;
grant execute on function public.shtab_overview(), public.shtab_rada_stats(int), public.shtab_know_list(), public.shtab_know_save(jsonb),
  public.shtab_know_del(uuid), public.shtab_chats(text, text, int), public.shtab_chat_flag(uuid, text, text), public.shtab_decide(uuid, boolean, text),
  public.shtab_agent_set(text, jsonb) to authenticated;
grant execute on function public.shtab_guard() to authenticated;
