-- Штаб, шаг 3: Калина собирает вопросы покупателей (а не ключевые слова) и ведёт статью до публикации на портале /voprosy/.
-- Путь: Вопрос → Структура (задание SEO GEO) → Голос брокеров → Проверка Калины → «Опубликовать» (сразу на портале, без репозитория).
-- Статья не выходит без хотя бы одного голоса брокера (status ok) и без проверки Калины без пунктов «исправить».
-- Только добавляет и заменяет функции; повторный запуск безопасен.

-- Вопросы покупателей: склеенные похожие формулировки, откуда и сколько раз спрашивали.
create table if not exists public.qa_questions (
  id uuid primary key default gen_random_uuid(),
  text text not null,                                   -- вопрос, как его задают люди (на языке lang)
  lang text not null default 'ru' check (lang in ('bg', 'ru', 'en')),
  aud text not null default 'both' check (aud in ('in', 'abroad', 'both')),   -- в Болгарии / из-за рубежа
  langs text[] not null default '{}',                   -- на каких языках спрашивали
  countries text[] not null default '{}',               -- откуда (если понятно из вопроса), коды стран
  variants jsonb not null default '[]'::jsonb,          -- похожие формулировки (до 10)
  src jsonb not null default '{}'::jsonb,               -- сколько раз: {"rada": n, "ask": n, "sc": n}
  hits int not null default 0,                          -- всего раз спросили (сумма src)
  volume int,                                           -- показов в Google (Search Console), если есть
  category text not null default 'pokupka',
  status text not null default 'new' check (status in ('new', 'plan', 'later', 'dropped')),
  article_id uuid references public.kalina_articles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists qa_questions_status_idx on public.qa_questions (status, hits desc);
alter table public.qa_questions enable row level security;
revoke all on public.qa_questions from anon, authenticated;

-- Вопросы из поля «Задайте вопрос» на /voprosy/ (пишет функция telegram, act qa_ask). Без имени и контактов.
create table if not exists public.qa_asks (
  id uuid primary key default gen_random_uuid(),
  q text not null check (char_length(q) between 8 and 400),
  lang text not null default 'ru',
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index if not exists qa_asks_new_idx on public.qa_asks (created_at) where handled_at is null;
alter table public.qa_asks enable row level security;
revoke all on public.qa_asks from anon, authenticated;

alter table public.kalina_articles add column if not exists question_id uuid references public.qa_questions(id) on delete set null;

-- Список Калины: + голоса по статьям, вопросы, новые вопросы с портала
create or replace function public.shtab_kalina_list() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return jsonb_build_object(
    'items', (select coalesce(jsonb_agg(to_jsonb(a) - 'draft_md' || jsonb_build_object(
        'has_draft', a.draft_md is not null and a.draft_md <> '',
        'words', coalesce(array_length(regexp_split_to_array(trim(a.draft_md), '\s+'), 1), 0),
        'v_ok', (select count(*) from qa_voices v where v.article_id = a.id and v.status = 'ok'),
        'v_wait', (select count(*) from qa_voices v where v.article_id = a.id and v.status in ('draft', 'sent'))) order by a.updated_at desc), '[]')
      from kalina_articles a where a.stage <> 'dropped' or a.updated_at > now() - interval '30 days'),
    'questions', (select coalesce(jsonb_agg(to_jsonb(q) order by (q.status = 'new') desc, q.hits desc, q.updated_at desc), '[]')
      from (select * from qa_questions where status <> 'dropped' or updated_at > now() - interval '30 days' order by hits desc limit 300) q),
    'asks', (select count(*) from qa_asks where handled_at is null),
    'q_last', (select settings->>'q_last' from shtab_agents where key = 'kalina'),
    'sc', (select r.data->'sc' from stoyan_reports r where r.kind = 'snap' and r.data ? 'sc' order by r.created_at desc limit 1),
    'month', (select coalesce(sum(cost_usd), 0) from ai_usage where kind like 'shtab_kalina%' and created_at >= date_trunc('month', now()))
  );
end $$;

-- Сохранить статью: как в 071, + audience (в Болгарии / из-за рубежа / всем).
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
      audience = case when p->>'audience' in ('in', 'abroad', 'both') then p->>'audience' else audience end,
      updated_at = now()
    where id = i returning * into r;
  end if;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'kalina_save', jsonb_build_object('id', r.id, 'title', r.title, 'stage', r.stage));
  return to_jsonb(r) - 'draft_md';
end $$;

-- Вопрос: «В план статьи» (создаёт статью-идею), «Позже», «Убрать», правка текста/аудитории.
create or replace function public.shtab_q_set(p_id uuid, p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare q qa_questions; a uuid;
begin
  perform public.shtab_guard();
  select * into q from qa_questions where id = p_id;
  if q.id is null then raise exception 'not found'; end if;
  if p->>'status' = 'plan' and q.article_id is null then
    insert into kalina_articles (title, lang, category, query, volume, source, notes, audience, question_id)
    values (left(coalesce(nullif(trim(p->>'text'), ''), q.text), 160), q.lang, q.category, '', q.volume, 'kalina',
      'Вопрос покупателей: спросили ' || q.hits || ' раз' || case when jsonb_array_length(q.variants) > 0 then '. Похожие: ' ||
        (select string_agg(x, '; ') from (select jsonb_array_elements_text(q.variants) x limit 5) s) else '' end,
      q.aud, q.id) returning id into a;
  end if;
  update qa_questions set
    status = coalesce(p->>'status', status),
    text = coalesce(nullif(trim(p->>'text'), ''), text),
    aud = coalesce(p->>'aud', aud),
    category = coalesce(p->>'category', category),
    article_id = coalesce(a, article_id),
    updated_at = now()
  where id = p_id returning * into q;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'kalina_q', jsonb_build_object('id', p_id) || p);
  return to_jsonb(q);
end $$;

-- «Опубликовать»: сразу на портале. Проверки: текст, адрес, голос брокера, проверка Калины без «исправить».
create or replace function public.shtab_kalina_publish(p_id uuid, p_slug text, p_aud text default null) returns jsonb language plpgsql security definer set search_path = public as $$
declare a kalina_articles; s text := lower(trim(coalesce(p_slug, '')));
begin
  perform public.shtab_guard();
  select * into a from kalina_articles where id = p_id;
  if a.id is null then raise exception 'not found'; end if;
  if coalesce(a.draft_md, '') = '' then raise exception 'Нет текста статьи'; end if;
  if s !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(s) not between 3 and 90 then raise exception 'Адрес: латиница, цифры и дефисы, от 3 до 90 знаков'; end if;
  if exists (select 1 from kalina_articles t where t.id <> a.id and t.lang = a.lang and t.slug = s and t.stage = 'published') then raise exception 'Такой адрес уже занят другой статьёй'; end if;
  if not exists (select 1 from qa_voices v where v.article_id = a.id and v.status = 'ok') then raise exception 'Нужен хотя бы один голос брокера'; end if;
  if a.check_ is null then raise exception 'Сначала проверка Калины'; end if;
  if coalesce((a.check_->>'bad')::int, 0) > 0 then raise exception 'В проверке есть пункты «исправить»'; end if;
  update kalina_articles set slug = s, stage = 'published', audience = coalesce(p_aud, audience),
    published_at = coalesce(published_at, now()), updated_at = now(),
    url = 'https://ogledko.app' || case a.lang when 'bg' then '/voprosy/' when 'ru' then '/ru/voprosy/' else '/en/questions/' end || s || '/'
  where id = p_id returning * into a;
  update shtab_decisions set status = 'done', decided_at = now() where agent = 'kalina' and status = 'open' and payload->>'article' = p_id::text;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'kalina_publish', jsonb_build_object('id', p_id, 'slug', s, 'url', a.url));
  return to_jsonb(a) - 'draft_md';
end $$;

-- «Снять с сайта»: статья возвращается в «Ждёт тебя», адрес сохраняется.
create or replace function public.shtab_kalina_unpublish(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare a kalina_articles;
begin
  perform public.shtab_guard();
  update kalina_articles set stage = 'wait', updated_at = now() where id = p_id and stage = 'published' returning * into a;
  if a.id is null then raise exception 'not found'; end if;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'kalina_unpublish', jsonb_build_object('id', p_id, 'slug', a.slug));
  return to_jsonb(a) - 'draft_md';
end $$;

revoke all on function public.shtab_kalina_list(), public.shtab_q_set(uuid, jsonb), public.shtab_kalina_publish(uuid, text, text), public.shtab_kalina_unpublish(uuid) from public, anon;
grant execute on function public.shtab_kalina_list(), public.shtab_q_set(uuid, jsonb), public.shtab_kalina_publish(uuid, text, text), public.shtab_kalina_unpublish(uuid) to authenticated, service_role;

select (select count(*) from public.qa_questions) as questions, (select count(*) from public.qa_asks) as asks;
