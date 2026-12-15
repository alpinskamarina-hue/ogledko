-- Штаб, этап 3: Калина — редактор Наръчника (блог ogledko.app/blog/).
-- Только добавляет. Тексты пишет проект «Огледко SEO GEO»; Калина ведёт путь статьи, готовит задания, проверяет и переводит.
-- Путь: idea → brief (задание готово) → writing (у SEO GEO) → review (текст вставлен, Калина проверяет) → wait (ждёт владельца)
--       → ready (одобрено, к выкладке на сайт) → published; dropped = отказались.

create table if not exists public.kalina_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  lang text not null default 'bg' check (lang in ('bg', 'ru', 'en')),
  category text not null default 'dokumenti' check (category in ('prodazhba', 'pokupka', 'dokumenti', 'naem', 'chuzhdenci', 'pazar', 'brokeri', 'drugi')),
  query text not null default '',          -- главный поисковый запрос
  volume int,                              -- поисков в месяц (из исследования или Search Console)
  position numeric,                        -- наше место в Google по запросу, если есть
  source text not null default 'manual' check (source in ('manual', 'stoyan', 'plan', 'kalina', 'translation')),
  stage text not null default 'idea' check (stage in ('idea', 'brief', 'writing', 'review', 'wait', 'ready', 'published', 'dropped')),
  brief jsonb,                             -- задание для SEO GEO
  draft_md text,                           -- готовый Markdown статьи (шапка + текст), как в content/blog/<lang>/<slug>.md
  check_ jsonb,                            -- результат проверки Калины
  notes text not null default '',
  slug text,
  translation text,                        -- общий ключ переводов
  parent_id uuid references public.kalina_articles(id) on delete set null,
  url text,
  src_decision uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists kalina_articles_stage_idx on public.kalina_articles (stage, updated_at desc);
alter table public.kalina_articles enable row level security;
revoke all on public.kalina_articles from anon, authenticated;

-- Калина включена: публикация только после владельца, задания в SEO GEO — спрашивать, темп 2 в неделю
update public.shtab_agents set on_ = true, trust = 'ask',
  settings = jsonb_build_object('publish', 'owner', 'briefs', 'ask', 'pace', 2) || coalesce(settings, '{}')
  where key = 'kalina' and not on_;

-- Первые идеи из исследования блога (3 декабря), только если таблица пустая
insert into public.kalina_articles (title, lang, category, query, volume, source, notes)
select * from (values
  ('Нотариални такси 2026: всички разходи при покупка', 'bg', 'dokumenti', 'нотариални такси', 7300, 'plan', 'Черновик уже написан в SEO GEO (ветка claude/project-thread-hcb34a). Вставить текст и проверить.'),
  ('Договор за наем: образец и какво да проверите', 'bg', 'naem', 'договор за наем', 2600, 'plan', ''),
  ('ЛНЧ за чужденци: как и къде се издава', 'bg', 'chuzhdenci', 'лнч', 1300, 'plan', ''),
  ('Комисионна на брокера: колко е и кой плаща', 'bg', 'prodazhba', 'комисионна за посредничество', 3400, 'plan', ''),
  ('Предварителен договор за покупко-продажба', 'bg', 'pokupka', 'предварителен договор', null, 'plan', ''),
  ('Документи за продажба на имот', 'bg', 'prodazhba', 'документи за продажба на имот', null, 'plan', ''),
  ('Как да стана брокер на недвижими имоти', 'bg', 'brokeri', 'как да стана брокер', 600, 'plan', ''),
  ('Купить квартиру в Болгарии у моря: с чего начать', 'ru', 'chuzhdenci', 'купить квартиру в болгарии', 2400, 'plan', '')
) v(title, lang, category, query, volume, source, notes)
where not exists (select 1 from public.kalina_articles);

-- Список статей (без текста) + темы из последнего снимка Стояна (запросы Search Console)
create or replace function public.shtab_kalina_list() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return jsonb_build_object(
    'items', (select coalesce(jsonb_agg(to_jsonb(a) - 'draft_md' || jsonb_build_object('has_draft', a.draft_md is not null and a.draft_md <> '', 'words', coalesce(array_length(regexp_split_to_array(trim(a.draft_md), '\s+'), 1), 0)) order by a.updated_at desc), '[]')
      from kalina_articles a where a.stage <> 'dropped' or a.updated_at > now() - interval '30 days'),
    'sc', (select r.data->'sc' from stoyan_reports r where r.kind = 'snap' and r.data ? 'sc' order by r.created_at desc limit 1),
    'month', (select coalesce(sum(cost_usd), 0) from ai_usage where kind like 'shtab_kalina%' and created_at >= date_trunc('month', now()))
  );
end $$;

create or replace function public.shtab_kalina_get(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return (select to_jsonb(a) from kalina_articles a where a.id = p_id);
end $$;

-- Создать или изменить статью. Поля, которых нет в p, не трогаются.
create or replace function public.shtab_kalina_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r kalina_articles; i uuid := nullif(p->>'id', '')::uuid;
begin
  perform public.shtab_guard();
  if i is null then
    insert into kalina_articles (title, lang, category, query, volume, source, notes, stage, draft_md)
    values (coalesce(nullif(trim(p->>'title'), ''), 'Без названия'), coalesce(p->>'lang', 'bg'), coalesce(p->>'category', 'dokumenti'), coalesce(p->>'query', ''),
      nullif(p->>'volume', '')::int, coalesce(p->>'source', 'manual'), coalesce(p->>'notes', ''), coalesce(p->>'stage', 'idea'), nullif(p->>'draft_md', ''))
    returning * into r;
  else
    update kalina_articles set
      title = case when p ? 'title' then coalesce(nullif(trim(p->>'title'), ''), title) else title end,
      lang = coalesce(p->>'lang', lang), category = coalesce(p->>'category', category),
      query = case when p ? 'query' then coalesce(p->>'query', '') else query end,
      volume = case when p ? 'volume' then nullif(p->>'volume', '')::int else volume end,
      notes = case when p ? 'notes' then coalesce(p->>'notes', '') else notes end,
      brief = case when p ? 'brief' then p->'brief' else brief end,
      draft_md = case when p ? 'draft_md' then nullif(p->>'draft_md', '') else draft_md end,
      check_ = case when p ? 'draft_md' then null else check_ end,   -- новый текст = новая проверка
      stage = case when p ? 'draft_md' and nullif(p->>'draft_md', '') is not null and stage in ('idea', 'brief', 'writing', 'wait') then 'review' else coalesce(p->>'stage', stage) end,
      slug = case when p ? 'slug' then nullif(p->>'slug', '') else slug end,
      url = case when p ? 'url' then nullif(p->>'url', '') else url end,
      updated_at = now()
    where id = i returning * into r;
  end if;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'kalina_save', jsonb_build_object('id', r.id, 'title', r.title, 'stage', r.stage));
  return to_jsonb(r) - 'draft_md';
end $$;

-- Перевести на этап: «Отправил в SEO GEO», «Опубликовать» (→ ready), «Вернуть», «Выложено», «Отказаться»
create or replace function public.shtab_kalina_stage(p_id uuid, p_stage text, p_note text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare r kalina_articles;
begin
  perform public.shtab_guard();
  if p_stage not in ('idea', 'brief', 'writing', 'review', 'wait', 'ready', 'published', 'dropped') then raise exception 'bad stage'; end if;
  update kalina_articles set stage = p_stage, updated_at = now(),
    notes = case when coalesce(p_note, '') <> '' then trim(both from notes || E'\n' || to_char(now() at time zone 'Europe/Sofia', 'DD.MM') || ': ' || p_note) else notes end,
    published_at = case when p_stage = 'published' then coalesce(published_at, now()) else published_at end
  where id = p_id returning * into r;
  if r.id is null then raise exception 'not found'; end if;
  -- карточки Калины по этой статье в «Решить» закрываются
  update shtab_decisions set status = 'done', decided_at = now() where agent = 'kalina' and status = 'open' and payload->>'article' = p_id::text;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'kalina_stage', jsonb_build_object('id', p_id, 'stage', p_stage, 'note', p_note));
  return to_jsonb(r) - 'draft_md';
end $$;

-- «Передать Калине» из совета Стояна: теперь сразу создаёт идею статьи (и карточку, как раньше)
create or replace function public.shtab_forward(p_id uuid, p_to text) returns jsonb language plpgsql security definer set search_path = public as $$
declare d shtab_decisions; n uuid; a uuid;
begin
  perform public.shtab_guard();
  if p_to not in ('rada', 'kalina', 'velin') then raise exception 'bad agent'; end if;
  select * into d from shtab_decisions where id = p_id;
  if d.id is null then raise exception 'not found'; end if;
  if p_to = 'kalina' then
    insert into kalina_articles (title, source, notes, src_decision) values (left(d.title, 160), 'stoyan', coalesce(d.body, ''), d.id) returning id into a;
  end if;
  insert into shtab_decisions (agent, kind, title, body, payload)
    values (p_to, 'info', 'От Стояна: ' || d.title, d.body, coalesce(d.payload, '{}') || jsonb_build_object('from', d.agent, 'src', d.id) || case when a is null then '{}'::jsonb else jsonb_build_object('article', a) end) returning id into n;
  update shtab_decisions set status = 'done', decided_at = now(), payload = coalesce(payload, '{}') || jsonb_build_object('forwarded', p_to) where id = p_id;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'forward', jsonb_build_object('id', p_id, 'to', p_to, 'title', d.title));
  return jsonb_build_object('id', n, 'article', a);
end $$;

revoke all on function public.shtab_kalina_list(), public.shtab_kalina_get(uuid), public.shtab_kalina_save(jsonb), public.shtab_kalina_stage(uuid, text, text), public.shtab_forward(uuid, text) from public, anon;
grant execute on function public.shtab_kalina_list(), public.shtab_kalina_get(uuid), public.shtab_kalina_save(jsonb), public.shtab_kalina_stage(uuid, text, text), public.shtab_forward(uuid, text) to authenticated, service_role;
