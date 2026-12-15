-- Штаб, этап 2: Стоян — аналитик (Google Analytics 4 + Search Console + база Огледко).
-- Только добавляет. Данные Google берёт функция telegram (секрет GOOGLE_SA_JSON), здесь — кэш отчётов и цифры базы.

-- Кэш снимков и недельные сводки Стояна
create table if not exists public.stoyan_reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'snap' check (kind in ('snap', 'weekly')),
  days int not null default 7,
  data jsonb not null default '{}',
  summary jsonb,
  created_at timestamptz not null default now()
);
create index if not exists stoyan_reports_kind_idx on public.stoyan_reports(kind, days, created_at desc);
alter table public.stoyan_reports enable row level security;
revoke all on public.stoyan_reports from anon, authenticated;

-- Советы Стояна: новый вид карточки, payload.to = rada|kalina|velin|decide
alter table public.shtab_decisions drop constraint if exists shtab_decisions_kind_check;
alter table public.shtab_decisions add constraint shtab_decisions_kind_check check (kind in ('knowledge', 'info', 'budget', 'advice'));

-- Стоян включён: сводка по понедельникам в 9:00 (Sofia), доверие «только отчёт»
update public.shtab_agents set on_ = true, trust = 'report', review_hour = 9,
  settings = coalesce(settings, '{}') || jsonb_build_object('weekly', coalesce(settings->>'weekly', 'mon'))
  where key = 'stoyan' and not on_;

-- Цифры базы за период и предыдущий такой же: регистрации, начали работать, Рада.
-- Вызывает функция telegram (service_role) или админ из Штаба.
create or replace function public.shtab_stoyan_db(p_days int default 7) returns jsonb language plpgsql security definer set search_path = public as $$
declare d int := greatest(1, least(coalesce(p_days, 7), 365));
  a timestamptz := now() - make_interval(days => d); b timestamptz := now() - make_interval(days => 2 * d);
begin
  if coalesce(auth.role(), '') <> 'service_role' then perform public.shtab_guard(); end if;
  return jsonb_build_object(
    'days', d,
    'reg', (select jsonb_object_agg(k, jsonb_build_object(
        'now',  (select count(*) from profiles where kind = k and created_at >= a),
        'prev', (select count(*) from profiles where kind = k and created_at >= b and created_at < a)))
      from unnest(array['broker', 'owner', 'developer']) k),
    -- «начали работать»: зарегистрировались в периоде и добавили объект, клиента или проект
    'active', (select jsonb_build_object('now', count(*) filter (where p.created_at >= a), 'prev', count(*) filter (where p.created_at < a))
      from profiles p where p.created_at >= b and (
        exists (select 1 from properties x where x.owner_id = p.id) or
        exists (select 1 from clients x where x.owner_id = p.id) or
        exists (select 1 from dev_projects x where x.owner_id = p.id))),
    'rada', (select jsonb_build_object(
        'chats', count(*) filter (where created_at >= a), 'chats_prev', count(*) filter (where created_at < a),
        'deep', count(*) filter (where created_at >= a and turns >= 3),
        'click', count(*) filter (where created_at >= a and cta_click is not null),
        'signup', count(*) filter (where created_at >= a and cta_click in ('signup', 'plus')))
      from rada_chats where created_at >= b),
    'rada_pages', (select coalesce(jsonb_object_agg(page, n), '{}') from (select page, count(*) n from rada_chats where created_at >= a group by page) t)
  );
end $$;

-- Последние сохранённые отчёты для комнаты Стояна
create or replace function public.shtab_stoyan_last() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return jsonb_build_object(
    'weekly', (select coalesce(jsonb_agg(to_jsonb(r) - 'data' order by r.created_at desc), '[]') from (select * from stoyan_reports where kind = 'weekly' order by created_at desc limit 8) r));
end $$;

-- «Передать Раде / Калине / Велину»: совет Стояна уходит карточкой в комнату агента, исходная закрывается
create or replace function public.shtab_forward(p_id uuid, p_to text) returns jsonb language plpgsql security definer set search_path = public as $$
declare d shtab_decisions; n uuid;
begin
  perform public.shtab_guard();
  if p_to not in ('rada', 'kalina', 'velin') then raise exception 'bad agent'; end if;
  select * into d from shtab_decisions where id = p_id;
  if d.id is null then raise exception 'not found'; end if;
  insert into shtab_decisions (agent, kind, title, body, payload)
    values (p_to, 'info', 'От Стояна: ' || d.title, d.body, coalesce(d.payload, '{}') || jsonb_build_object('from', d.agent, 'src', d.id)) returning id into n;
  update shtab_decisions set status = 'done', decided_at = now(), payload = coalesce(payload, '{}') || jsonb_build_object('forwarded', p_to) where id = p_id;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'forward', jsonb_build_object('id', p_id, 'to', p_to, 'title', d.title));
  return jsonb_build_object('id', n);
end $$;

revoke all on function public.shtab_stoyan_db(int), public.shtab_stoyan_last(), public.shtab_forward(uuid, text) from public, anon;
grant execute on function public.shtab_stoyan_db(int), public.shtab_stoyan_last(), public.shtab_forward(uuid, text) to authenticated, service_role;

-- Правила агента: теперь и settings (у Стояна: weekly = mon|day|off)
create or replace function public.shtab_agent_set(p_key text, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r shtab_agents;
begin
  perform public.shtab_guard();
  update shtab_agents set
    on_ = coalesce((p->>'on_')::boolean, on_),
    trust = coalesce(p->>'trust', trust),
    daily_usd = coalesce((p->>'daily_usd')::numeric, daily_usd),
    review_hour = coalesce((p->>'review_hour')::int, review_hour),
    settings = case when jsonb_typeof(p->'settings') = 'object' then coalesce(settings, '{}') || (p->'settings') else settings end,
    updated_at = now()
  where key = p_key returning * into r;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'agent_set', jsonb_build_object('key', p_key) || p);
  return to_jsonb(r);
end $$;
