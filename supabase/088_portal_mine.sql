-- Вкладка «Портал» в кабинете Pro и Owner: что происходит с моими объектами на портале.
-- portal_events.t — share_token объекта для шагов, которые относятся к одному объекту
-- (fav — добавили в избранное на портале, ask — первый вопрос в чате живой ссылки, открытой с портала).
alter table public.portal_events add column if not exists t text;
create index if not exists portal_events_t_idx on public.portal_events(t, at desc) where t is not null;

-- Счётчики по моим объектам за N дней. Только свои объекты (owner_id = вызывающий), без данных посетителей.
-- views/visitors/long — открытия живой ссылки с портала (property_views.src = 'portal'; ?preview=1 не пишется),
-- book — клиенты, оставившие контакт/записавшиеся с портала, d7 — открытия по дням за 7 дней (старший первым),
-- w1/w0 — открытия за прошлую и эту неделю, langs — язык страницы.
create or replace function public.portal_mine(days int default 30)
returns table (property_id uuid, views bigint, visitors bigint, long_views bigint, fav bigint, ask bigint, book bigint,
               d7 int[], w0 bigint, w1 bigint, langs jsonb)
language sql stable security definer set search_path = public as $$
  with me as (select id, share_token from public.properties where owner_id = auth.uid()),
  per as (select make_interval(days => greatest(1, least(coalesce(days, 30), 365))) as iv),
  v as (
    select pv.property_id, pv.visitor, pv.seconds, pv.lang, pv.created_at
    from public.property_views pv join me on me.id = pv.property_id, per
    where pv.src = 'portal' and pv.created_at > now() - per.iv
  ),
  e as (
    select me.id as property_id, pe.ev, pe.v
    from public.portal_events pe join me on me.share_token = pe.t, per
    where pe.t is not null and pe.at > now() - per.iv and pe.ev in ('fav', 'ask')
  ),
  c as (
    select cl.property_id, count(*) as n
    from public.clients cl join me on me.id = cl.property_id, per
    where cl.source = 'Портал' and cl.created_at > now() - per.iv
    group by cl.property_id
  )
  select me.id,
    (select count(*) from v where v.property_id = me.id),
    (select count(distinct v.visitor) from v where v.property_id = me.id),
    (select count(*) from v where v.property_id = me.id and v.seconds >= 60),
    (select count(distinct e.v) from e where e.property_id = me.id and e.ev = 'fav'),
    (select count(distinct e.v) from e where e.property_id = me.id and e.ev = 'ask'),
    coalesce((select c.n from c where c.property_id = me.id), 0),
    array(select (select count(*) from v where v.property_id = me.id and v.created_at::date = (current_date - g))::int
          from generate_series(6, 0, -1) g),
    (select count(*) from v where v.property_id = me.id and v.created_at > now() - interval '7 days'),
    (select count(*) from v where v.property_id = me.id and v.created_at <= now() - interval '7 days' and v.created_at > now() - interval '14 days'),
    coalesce((select jsonb_object_agg(l, n) from (select coalesce(nullif(lower(left(v.lang, 2)), ''), '?') l, count(*) n from v where v.property_id = me.id group by 1) x), '{}'::jsonb)
  from me;
$$;
revoke all on function public.portal_mine(int) from public, anon;
grant execute on function public.portal_mine(int) to authenticated;
