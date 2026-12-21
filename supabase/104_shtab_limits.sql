-- Штаб, шаг 2: у каждого агента свой дневной лимит и отдельный запуск Штаба.
-- Раньше Рада, Стоян и Калина делили один лимит (всё kind 'shtab%' за сутки), а разбор Рады и сводка Стояна шли внутри 5-минутного крона напоминаний.
-- Только добавляет и заменяет функции; повторный запуск безопасен. Сначала выложить функцию telegram (она понимает ?shtab=1), потом эту миграцию.

-- Чей это расход: по kind из ai_usage.
create or replace function private.shtab_kind_agent(k text) returns text language sql immutable as $$
  select case
    when k = 'shtab_review' or k like 'shtab_rada%' then 'rada'
    when k like 'shtab_stoyan%' then 'stoyan'
    when k like 'shtab_kalina%' then 'kalina'
    when k like 'shtab_velin%' then 'velin'
    when k like 'yavor%' then 'yavor'
  end $$;
revoke all on function private.shtab_kind_agent(text) from public, anon, authenticated;

-- Обзор Штаба: + spent {агент: {today (с полуночи по Софии), month}}.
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
    'spent', (select coalesce(jsonb_object_agg(a, jsonb_build_object('today', coalesce(t, 0), 'month', coalesce(m, 0))), '{}'::jsonb) from (
        select private.shtab_kind_agent(kind) a,
          sum(cost_usd) filter (where created_at >= (date_trunc('day', now() at time zone 'Europe/Sofia') at time zone 'Europe/Sofia')) t,
          sum(cost_usd) filter (where created_at >= date_trunc('month', now())) m
        from ai_usage
        where created_at >= least(date_trunc('month', now()), now() - interval '1 day') and (kind like 'shtab%' or kind like 'yavor%')
        group by 1) s where a is not null),
    'agents', (select coalesce(jsonb_agg(to_jsonb(a) order by array_position(array['rada', 'stoyan', 'kalina', 'yavor', 'velin'], a.key)), '[]') from shtab_agents a),
    'decisions', (select coalesce(jsonb_agg(to_jsonb(d) order by d.created_at desc), '[]') from (select * from shtab_decisions where status = 'open' order by created_at desc limit 50) d),
    'pending', (select count(*) from rada_knowledge where status = 'pending')
  ) into r;
  return r;
end $$;

-- Отдельный крон Штаба: каждые 10 минут (разбор Рады в её час, сводка Стояна), не мешает напоминаниям брокерам.
select cron.unschedule('ogledko-shtab') where exists (select 1 from cron.job where jobname = 'ogledko-shtab');
select cron.schedule('ogledko-shtab', '*/10 * * * *', $cron$
  select net.http_post(
    url := 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?shtab=1',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select value from private.app_config where key = 'cron')),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000)
$cron$);

select jobname, schedule from cron.job where jobname in ('ogledko-remind', 'ogledko-shtab', 'ogledko-groups') order by 1;
