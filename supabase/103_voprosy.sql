-- 103: раздел «Вопросы» на портале (ogledko.app/voprosy/, /ru/voprosy/, /en/questions/) — статьи-ответы на вопросы покупателей
-- с «Голосом брокера». Статьи живут в kalina_articles (Markdown в draft_md), страницы рисует функция Vercel api/q.js прямо из базы:
-- «Опубликовать» в Штабе = статья сразу на сайте, без ручной выкладки.
-- Голос брокера: qa_voices — 2–5 предложений к разделу статьи (по заголовку «## »), вид voice (совет) или case (случай из практики).
-- Статья видна на сайте, только если она published, у неё есть адрес (slug) и хотя бы один опубликованный голос.
-- Только добавляет. Повторный запуск безопасен.

alter table public.kalina_articles add column if not exists audience text not null default 'both';
do $$ begin
  alter table public.kalina_articles add constraint kalina_articles_audience_chk check (audience in ('in', 'abroad', 'both'));
exception when duplicate_object then null; end $$;
create unique index if not exists kalina_articles_slug_lang_idx on public.kalina_articles (lang, slug) where slug is not null and stage = 'published';

create table if not exists public.qa_voices (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.kalina_articles(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete set null,   -- брокер; null = голос от команды Огледко (имя в name)
  name text,                                   -- подпись, если брокера нет в Огледко или нужно иначе
  section text not null default '',            -- заголовок раздела «## …», после которого стоит голос ('' = после короткого ответа)
  kind text not null default 'voice' check (kind in ('voice', 'case')),
  body text not null check (length(body) between 20 and 1500),
  status text not null default 'sent' check (status in ('draft', 'sent', 'ok', 'hidden')),
  checked boolean not null default false,      -- брокер подтвердил факты раздела
  pos int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists qa_voices_article_idx on public.qa_voices (article_id, status);
create index if not exists qa_voices_owner_idx on public.qa_voices (owner_id);
alter table public.qa_voices enable row level security;
revoke all on public.qa_voices from anon, authenticated;

-- Публичная подпись брокера: только то, что он сам показывает на своей странице /b/<ник>/
create or replace function public.qa_broker_pub(p uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', pr.full_name, 'city', pr.city, 'handle', pr.handle, 'photo', pr.photo_path, 'since', pr.since_year,
    'langs', pr.langs, 'agency', pr.agency)
  from profiles pr where pr.id = p and pr.blocked_at is null;
$$;
revoke all on function public.qa_broker_pub(uuid) from public, anon, authenticated;

create or replace function public.qa_voices_pub(p_article uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'section', v.section, 'kind', v.kind, 'body', v.body, 'checked', v.checked,
      'at', coalesce(v.published_at, v.updated_at), 'name', v.name, 'b', case when v.owner_id is null then null else public.qa_broker_pub(v.owner_id) end)
    order by v.pos, v.created_at), '[]'::jsonb)
  from qa_voices v where v.article_id = p_article and v.status = 'ok';
$$;
revoke all on function public.qa_voices_pub(uuid) from public, anon, authenticated;

-- Список для страницы /voprosy/ (и карты сайта): опубликованные статьи языка с голосами
create or replace function public.qa_public_list(p_lang text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'at' desc), '[]'::jsonb) from (
    select jsonb_build_object('id', a.id, 'slug', a.slug, 'lang', a.lang, 'translation', a.translation, 'category', a.category, 'audience', a.audience,
      'title', a.title, 'md', a.draft_md, 'at', coalesce(a.updated_at, a.published_at), 'published_at', a.published_at,
      'voices', public.qa_voices_pub(a.id)) x
    from kalina_articles a
    where a.stage = 'published' and a.slug is not null and a.draft_md is not null and (p_lang is null or a.lang = p_lang)
      and exists (select 1 from qa_voices v where v.article_id = a.id and v.status = 'ok')
    limit 500) s;
$$;

-- Одна статья + адреса её переводов
create or replace function public.qa_public_get(p_lang text, p_slug text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare a kalina_articles;
begin
  select * into a from kalina_articles where lang = p_lang and slug = p_slug and stage = 'published' and draft_md is not null
    and exists (select 1 from qa_voices v where v.article_id = kalina_articles.id and v.status = 'ok') limit 1;
  if a.id is null then return null; end if;
  return jsonb_build_object('id', a.id, 'slug', a.slug, 'lang', a.lang, 'translation', a.translation, 'category', a.category, 'audience', a.audience,
    'title', a.title, 'md', a.draft_md, 'at', coalesce(a.updated_at, a.published_at), 'published_at', a.published_at,
    'voices', public.qa_voices_pub(a.id),
    'twins', (select coalesce(jsonb_agg(jsonb_build_object('lang', t.lang, 'slug', t.slug)), '[]'::jsonb) from kalina_articles t
      where t.id <> a.id and t.stage = 'published' and t.slug is not null and a.translation is not null and t.translation = a.translation
        and exists (select 1 from qa_voices v where v.article_id = t.id and v.status = 'ok')));
end $$;

revoke all on function public.qa_public_list(text), public.qa_public_get(text, text) from public;
grant execute on function public.qa_public_list(text), public.qa_public_get(text, text) to anon, authenticated, service_role;

-- Штаб: голоса статьи (все статусы) и сохранение голоса от имени брокера или команды. Вкладка «Голос» в Pro — следующий шаг.
create or replace function public.shtab_qa_voices(p_article uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return (select coalesce(jsonb_agg(to_jsonb(v) || jsonb_build_object('b', case when v.owner_id is null then null else public.qa_broker_pub(v.owner_id) end)
    order by v.pos, v.created_at), '[]'::jsonb) from qa_voices v where v.article_id = p_article);
end $$;

create or replace function public.shtab_qa_voice_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare r qa_voices; i uuid := nullif(p->>'id', '')::uuid;
begin
  perform public.shtab_guard();
  if i is null then
    insert into qa_voices (article_id, owner_id, name, section, kind, body, status, checked, pos)
    values ((p->>'article_id')::uuid, nullif(p->>'owner_id', '')::uuid, nullif(trim(p->>'name'), ''), coalesce(p->>'section', ''),
      coalesce(p->>'kind', 'voice'), trim(p->>'body'), coalesce(p->>'status', 'sent'), coalesce((p->>'checked')::boolean, false), coalesce((p->>'pos')::int, 0))
    returning * into r;
  else
    update qa_voices set
      section = coalesce(p->>'section', section), kind = coalesce(p->>'kind', kind), body = coalesce(nullif(trim(p->>'body'), ''), body),
      status = coalesce(p->>'status', status), checked = coalesce((p->>'checked')::boolean, checked), pos = coalesce((p->>'pos')::int, pos),
      name = case when p ? 'name' then nullif(trim(p->>'name'), '') else name end, updated_at = now()
    where id = i returning * into r;
  end if;
  if r.id is null then raise exception 'not found'; end if;
  if r.status = 'ok' and r.published_at is null then update qa_voices set published_at = now() where id = r.id returning * into r; end if;
  update kalina_articles set updated_at = now() where id = r.article_id and stage = 'published';
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'qa_voice', jsonb_build_object('id', r.id, 'article', r.article_id, 'status', r.status));
  return to_jsonb(r);
end $$;

revoke all on function public.shtab_qa_voices(uuid), public.shtab_qa_voice_save(jsonb) from public, anon;
grant execute on function public.shtab_qa_voices(uuid), public.shtab_qa_voice_save(jsonb) to authenticated;
