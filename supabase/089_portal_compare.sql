-- «Сравнить объекты» на портале (ds/mock-compare.html): портал пишет portal_events ev='cmp' с t = share_token,
-- когда покупатель добавляет объект в сравнение (один раз на объект в браузере). portal_mine отдаёт cmp — сколько
-- разных посетителей добавили объект в сравнение за период (вкладка «Портал» в кабинете Pro и Owner).
-- Тип результата меняется, поэтому функцию пересоздаём.
drop function if exists public.portal_mine(int);
create or replace function public.portal_mine(days int default 30)
returns table (property_id uuid, views bigint, visitors bigint, long_views bigint, fav bigint, ask bigint, book bigint, cmp bigint,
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
    where pe.t is not null and pe.at > now() - per.iv and pe.ev in ('fav', 'ask', 'cmp')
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
    (select count(distinct e.v) from e where e.property_id = me.id and e.ev = 'cmp'),
    array(select (select count(*) from v where v.property_id = me.id and v.created_at::date = (current_date - g))::int
          from generate_series(6, 0, -1) g),
    (select count(*) from v where v.property_id = me.id and v.created_at > now() - interval '7 days'),
    (select count(*) from v where v.property_id = me.id and v.created_at <= now() - interval '7 days' and v.created_at > now() - interval '14 days'),
    coalesce((select jsonb_object_agg(l, n) from (select coalesce(nullif(lower(left(v.lang, 2)), ''), '?') l, count(*) n from v where v.property_id = me.id group by 1) x), '{}'::jsonb)
  from me;
$$;
revoke all on function public.portal_mine(int) from public, anon;
grant execute on function public.portal_mine(int) to authenticated;
