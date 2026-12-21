-- 106: вкладка «Голос» в Огледко Pro (/app/#voice). Брокер видит статьи «Вопросов», которые ждут голоса, и сам пишет
-- или надиктовывает 2–5 предложений к разделу статьи. Голос уходит Калине на проверку (status 'sent'); на сайте он
-- появляется, только когда владелец в Штабе принял его (status 'ok'). Значок «Эксперт» = есть принятый голос
-- в опубликованной статье. Заявки «Спросить брокера» со статьи приходят в CRM с источником «Наръчник».
-- Только добавляет и пересоздаёт функции. Повторный запуск безопасен.

alter table public.qa_voices add column if not exists mine_at timestamptz;   -- когда брокер отметил «Это мои слова и мой опыт»

-- Публичная подпись брокера + значок «Эксперт» (читает api/q.js и страница брокера /b/<ник>/)
create or replace function public.qa_broker_pub(p uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', pr.full_name, 'city', pr.city, 'handle', pr.handle, 'photo', pr.photo_path, 'since', pr.since_year,
    'langs', pr.langs, 'agency', pr.agency,
    'expert', exists (select 1 from qa_voices v join kalina_articles a on a.id = v.article_id
      where v.owner_id = pr.id and v.status = 'ok' and a.stage = 'published'))
  from profiles pr where pr.id = p and pr.blocked_at is null;
$$;
revoke all on function public.qa_broker_pub(uuid) from public, anon, authenticated;

-- Значок для страницы брокера: число принятых голосов в опубликованных статьях
create or replace function public.qa_expert(p_handle text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('n', count(*), 'items', coalesce(jsonb_agg(distinct jsonb_build_object('title', a.title, 'url', a.url)) filter (where a.url is not null), '[]'::jsonb))
  from profiles pr join qa_voices v on v.owner_id = pr.id and v.status = 'ok'
    join kalina_articles a on a.id = v.article_id and a.stage = 'published'
  where pr.handle = p_handle and pr.blocked_at is null;
$$;
revoke all on function public.qa_expert(text) from public;
grant execute on function public.qa_expert(text) to anon, authenticated, service_role;

-- Вкладка «Голос»: статьи, которые ждут голоса брокеров, мои голоса и итоги
create or replace function public.pro_voice_list() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'auth'; end if;
  return jsonb_build_object(
    'open', (select coalesce(jsonb_agg(x order by (x->>'mine_n')::int, x->>'at' desc), '[]'::jsonb) from (
      select jsonb_build_object('id', a.id, 'title', a.title, 'lang', a.lang, 'audience', a.audience, 'category', a.category,
        'stage', a.stage, 'url', a.url, 'md', a.draft_md, 'at', a.updated_at,
        'v_ok', (select count(*) from qa_voices v where v.article_id = a.id and v.status = 'ok'),
        'mine_n', (select count(*) from qa_voices v where v.article_id = a.id and v.owner_id = me),
        'others', (select coalesce(jsonb_agg(jsonb_build_object('section', v.section, 'kind', v.kind, 'body', v.body,
            'name', coalesce((select pr.full_name from profiles pr where pr.id = v.owner_id), v.name, 'Огледко'))), '[]'::jsonb)
          from qa_voices v where v.article_id = a.id and v.status = 'ok' and v.owner_id is distinct from me)) x
      from kalina_articles a
      where a.stage in ('wait', 'ready', 'published') and a.draft_md is not null
      order by a.updated_at desc limit 60) s),
    'mine', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'article_id', v.article_id, 'title', a.title, 'url', a.url,
        'stage', a.stage, 'section', v.section, 'kind', v.kind, 'body', v.body, 'status', v.status, 'checked', v.checked,
        'at', v.updated_at, 'published_at', v.published_at) order by v.updated_at desc), '[]'::jsonb)
      from qa_voices v join kalina_articles a on a.id = v.article_id where v.owner_id = me),
    'stats', jsonb_build_object(
      'ok', (select count(*) from qa_voices v join kalina_articles a on a.id = v.article_id where v.owner_id = me and v.status = 'ok' and a.stage = 'published'),
      'wait', (select count(*) from qa_voices v where v.owner_id = me and v.status = 'sent'),
      'leads', (select count(*) from clients c where c.owner_id = me and c.source = 'Наръчник'),
      'leads30', (select count(*) from clients c where c.owner_id = me and c.source = 'Наръчник' and c.created_at > now() - interval '30 days')),
    'handle', (select handle from profiles where id = me));
end $$;

-- Сохранить свой голос: черновик или «Отправить» (нужно «Это мои слова»). Принятый голос после правки снова идёт на проверку.
create or replace function public.pro_voice_save(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r qa_voices; i uuid := nullif(p->>'id', '')::uuid; st text := coalesce(p->>'status', 'draft');
  b text := trim(coalesce(p->>'body', '')); art uuid; n int;
begin
  if me is null then raise exception 'auth'; end if;
  if st not in ('draft', 'sent') then raise exception 'Може да запазите чернова или да изпратите'; end if;
  if length(b) < 20 then raise exception 'Напишете поне едно-две изречения (от 20 знака)'; end if;
  if length(b) > 1500 then raise exception 'Твърде дълго: до 1500 знака'; end if;
  if st = 'sent' and coalesce((p->>'mine')::boolean, false) is not true then raise exception 'Отбележете „Това са моите думи и моят опит“'; end if;
  if b ~* '(https?://|www\.)' then raise exception 'Без линкове: Огледко сам добавя линк към вашата страница'; end if;
  if i is null then
    art := (p->>'article_id')::uuid;
    if not exists (select 1 from kalina_articles a where a.id = art and a.stage in ('wait', 'ready', 'published') and a.draft_md is not null) then
      raise exception 'Статията вече не чака гласове'; end if;
    select count(*) into n from qa_voices where owner_id = me and created_at > now() - interval '1 day';
    if n >= 30 then raise exception 'Стига за днес: до 30 гласа на ден'; end if;
    insert into qa_voices (article_id, owner_id, section, kind, body, status, checked, mine_at)
    values (art, me, coalesce(p->>'section', ''), case when p->>'kind' = 'case' then 'case' else 'voice' end, b, st,
      coalesce((p->>'checked')::boolean, false), case when st = 'sent' then now() end)
    returning * into r;
  else
    update qa_voices set section = coalesce(p->>'section', section), kind = case when p ? 'kind' then case when p->>'kind' = 'case' then 'case' else 'voice' end else kind end,
      body = b, status = st, checked = coalesce((p->>'checked')::boolean, checked),
      mine_at = case when st = 'sent' then now() else mine_at end, updated_at = now()
    where id = i and owner_id = me returning * into r;
    if r.id is null then raise exception 'not found'; end if;
  end if;
  return to_jsonb(r);
end $$;

-- Убрать свой голос (черновик, на проверке или скрытый). Принятый голос убирает только владелец в Штабе.
create or replace function public.pro_voice_delete(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n int;
begin
  if me is null then raise exception 'auth'; end if;
  delete from qa_voices where id = p_id and owner_id = me and status <> 'ok';
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Публикуван глас се сваля само през поддръжката'; end if;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.pro_voice_list(), public.pro_voice_save(jsonb), public.pro_voice_delete(uuid) from public, anon;
grant execute on function public.pro_voice_list(), public.pro_voice_save(jsonb), public.pro_voice_delete(uuid) to authenticated;
