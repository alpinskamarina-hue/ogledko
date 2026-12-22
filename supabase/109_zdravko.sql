-- 109: Здравко — технический директор Штаба. Следит, чтобы открывались сайты, кабинеты, живые ссылки и сервисы,
-- чтобы шли кроны и была в порядке защита. Мелкое чинит сам (повтор крона, откат сайта на прошлую рабочую версию),
-- ошибки в коде отдаёт Claude (tech_incidents.need_code), владельца зовёт только по важному.
-- Проверки делает отдельная функция zdravko (не telegram: сторож не должен падать вместе с тем, что сторожит),
-- крон ogledko-tech каждые 5 минут. Без ИИ, кроме короткого разбора сбоя.

insert into public.shtab_agents (key, name, role, on_, trust, daily_usd, review_hour, settings)
values ('zdravko', 'Здравко', 'Технический директор', true, 'report', 0.5, 20,
  '{"every": 5, "alert_min": 3, "quiet_from": 23, "quiet_to": 8, "code_auto": true, "evening": "all"}')
on conflict (key) do nothing;
-- ключ, по которому сессия Claude забирает сбои, ждущие правки кода (GET zdravko?code=<ключ>)
update public.shtab_agents set settings = settings || jsonb_build_object('code_key', encode(extensions.gen_random_bytes(16), 'hex'))
  where key = 'zdravko' and not settings ? 'code_key';

-- «tech»: карточка Здравко, которая ждёт владельца (например, ключ). Встаёт в «Решить».
alter table public.shtab_decisions drop constraint if exists shtab_decisions_kind_check;
alter table public.shtab_decisions add constraint shtab_decisions_kind_check check (kind in ('knowledge', 'info', 'budget', 'advice', 'tech'));

-- Последнее состояние каждой проверки (одна строка на ключ) и короткая история для полоски «доступность».
create table if not exists public.tech_checks (
  key text primary key,            -- 'site:/pro/', 'svc:auth', 'cron:ogledko-remind', 'sec:rls' …
  grp text not null,               -- site | cab | svc | cron | sec
  label text not null,
  ok boolean not null,
  warn boolean not null default false,  -- работает, но есть замечание (нет ключа, медленно)
  ms int,
  info text not null default '',
  fails int not null default 0,    -- сколько проверок подряд с ошибкой
  since timestamptz not null default now(),  -- с какого момента такое состояние
  at timestamptz not null default now()
);
create table if not exists public.tech_runs (
  at timestamptz primary key default now(),
  total int not null, bad int not null, warn int not null, ms int not null default 0
);
create index if not exists tech_runs_at_idx on public.tech_runs (at desc);

-- Сбои: что случилось, что Здравко сделал, нужна ли правка кода.
create table if not exists public.tech_incidents (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  title text not null,
  body text not null default '',
  level text not null default 'warn' check (level in ('warn', 'crit')),
  status text not null default 'open' check (status in ('open', 'fixed', 'gone', 'code', 'owner')),
  -- open: идёт; fixed: Здравко починил сам; gone: прошло само; code: ждёт правки кода (Claude); owner: нужен владелец
  actions jsonb not null default '[]'::jsonb,   -- [{at, what, ok, note}]
  need_code boolean not null default false,
  code_note text not null default '',          -- что видно в логах, для задачи Claude
  alerted_at timestamptz,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create index if not exists tech_incidents_open_idx on public.tech_incidents (key) where ended_at is null;
create index if not exists tech_incidents_started_idx on public.tech_incidents (started_at desc);

alter table public.tech_checks enable row level security;
alter table public.tech_runs enable row level security;
alter table public.tech_incidents enable row level security;
revoke all on public.tech_checks, public.tech_runs, public.tech_incidents from anon, authenticated;

-- Расходы Здравко (kind zdravko*) — в его строке «сегодня $x из $y».
create or replace function private.shtab_kind_agent(k text) returns text language sql immutable as $$
  select case
    when k = 'shtab_review' or k like 'shtab_rada%' then 'rada'
    when k like 'shtab_stoyan%' then 'stoyan'
    when k like 'shtab_kalina%' then 'kalina'
    when k like 'shtab_velin%' then 'velin'
    when k like 'yavor%' then 'yavor'
    when k like 'zdravko%' then 'zdravko'
  end $$;
revoke all on function private.shtab_kind_agent(text) from public, anon, authenticated;

-- Для функции zdravko (только service_role): состояние кронов, защита базы, ключ кронов, повтор крона.
create or replace function public.tech_db_state() returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  select jsonb_build_object(
    'crons', (select coalesce(jsonb_agg(jsonb_build_object(
        'name', j.jobname, 'schedule', j.schedule, 'active', j.active,
        'last', (select jsonb_build_object('status', d.status, 'start', d.start_time, 'end', d.end_time, 'msg', left(coalesce(d.return_message, ''), 200))
                 from cron.job_run_details d where d.jobid = j.jobid order by d.start_time desc limit 1),
        'fail24', (select count(*) from cron.job_run_details d where d.jobid = j.jobid and d.status = 'failed' and d.start_time > now() - interval '24 hours')
      ) order by j.jobname), '[]') from cron.job j where j.jobname like 'ogledko-%'),
    -- ответы функций на http-кроны (pg_net): ошибки и таймауты за 30 минут
    'http', (select jsonb_build_object('n', count(*), 'bad', count(*) filter (where timed_out or error_msg is not null or status_code >= 500),
        'last_bad', max(created) filter (where timed_out or error_msg is not null or status_code >= 500))
      from net._http_response where created > now() - interval '30 minutes'),
    'no_rls', (select coalesce(jsonb_agg(c.relname order by c.relname), '[]') from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
    'tables', (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'),
    'buckets', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'public', public) order by id), '[]') from storage.buckets),
    'ai', public.ai_spent_24h(),
    'hits', (select coalesce(jsonb_agg(x), '[]') from (select k, sum(n) n from public.rate_hits where w > now() - interval '1 hour' and k like 'ip:%' group by k order by 2 desc limit 3) x),
    'logins', (select count(*) from auth.audit_log_entries where created_at > now() - interval '24 hours' and payload->>'action' = 'login'),
    'sample', (select jsonb_build_object('share', (select share_token from public.properties where share_token is not null and status = 'Активен' order by updated_at desc limit 1),
        'feed', (select feed_token from public.profiles where feed_token is not null limit 1)))
  ) into r;
  return r;
end $$;

create or replace function public.tech_cron_key() returns text language sql stable security definer set search_path = '' as $$
  select value from private.app_config where key = 'cron' $$;

-- Повтор упавшего крона: та же команда, что в расписании (только наши ogledko-*, кроме самого Здравко).
create or replace function public.tech_cron_rerun(p_name text) returns boolean language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  if p_name not like 'ogledko-%' or p_name = 'ogledko-tech' then return false; end if;
  select command into c from cron.job where jobname = p_name;
  if c is null then return false; end if;
  execute c;
  return true;
end $$;

revoke execute on function public.tech_db_state(), public.tech_cron_key(), public.tech_cron_rerun(text) from public, anon, authenticated;
grant execute on function public.tech_db_state(), public.tech_cron_key(), public.tech_cron_rerun(text) to service_role;

-- Комната Здравко в Штабе (только владелец).
create or replace function public.shtab_tech_state() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return jsonb_build_object(
    'checks', (select coalesce(jsonb_agg(to_jsonb(c) order by c.grp, c.label), '[]') from tech_checks c),
    'last', (select to_jsonb(r) from tech_runs r order by at desc limit 1),
    -- доступность по дням за 30 дней: доля прогонов без ошибок
    'days', (select coalesce(jsonb_agg(jsonb_build_object('d', d, 'up', up, 'n', n) order by d), '[]') from (
        select (at at time zone 'Europe/Sofia')::date d, count(*) n, round(100.0 * count(*) filter (where bad = 0) / count(*), 2) up
        from tech_runs where at > now() - interval '30 days' group by 1) x),
    'up30', (select round(100.0 * count(*) filter (where bad = 0) / nullif(count(*), 0), 2) from tech_runs where at > now() - interval '30 days'),
    'incidents', (select coalesce(jsonb_agg(to_jsonb(i) order by i.started_at desc), '[]') from (select * from tech_incidents where started_at > now() - interval '7 days' or ended_at is null order by started_at desc limit 40) i),
    'week', (select jsonb_build_object('n', count(*), 'fixed', count(*) filter (where status in ('fixed', 'gone'))) from tech_incidents where started_at > now() - interval '7 days')
  );
end $$;

-- Пометить «правку кода сделали» / «понятно» (закрыть сбой вручную).
create or replace function public.shtab_tech_close(p_id uuid, p_note text default '') returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  update tech_incidents set ended_at = coalesce(ended_at, now()), status = case when status in ('code', 'owner', 'open') then 'fixed' else status end,
    actions = actions || jsonb_build_array(jsonb_build_object('at', now(), 'what', 'closed', 'ok', true, 'note', coalesce(p_note, '')))
  where id = p_id;
end $$;

revoke execute on function public.shtab_tech_state(), public.shtab_tech_close(uuid, text) from public, anon;
grant execute on function public.shtab_tech_state(), public.shtab_tech_close(uuid, text) to authenticated;

-- Обзор Штаба: Здравко в порядке команды последним.
-- (shtab_overview сортирует по array_position; ключа нет в массиве → в конце списка, менять функцию не нужно.)

-- Крон Здравко: каждые 5 минут функция zdravko делает обход.
select cron.unschedule('ogledko-tech') where exists (select 1 from cron.job where jobname = 'ogledko-tech');
select cron.schedule('ogledko-tech', '*/5 * * * *', $cron$
  select net.http_post(
    url := 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/zdravko?tick=1',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select value from private.app_config where key = 'cron')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000)
$cron$);

-- Чистка: история прогонов 35 дней, сбои 90 дней (в том же кроне Здравко раз в сутки).
create or replace function public.tech_purge() returns void language sql security definer set search_path = '' as $$
  delete from public.tech_runs where at < now() - interval '35 days';
  delete from public.tech_incidents where ended_at is not null and started_at < now() - interval '90 days';
$$;
revoke execute on function public.tech_purge() from public, anon, authenticated;
grant execute on function public.tech_purge() to service_role;
