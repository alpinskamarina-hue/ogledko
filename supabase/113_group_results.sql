-- 113: what each group brings, learned from the posts of all Ogledko users in 90 days (assets/og-promo.js score, repeats, the slot for a new group).
-- group_results() returns only numbers per group, never who posted or which listing:
--   posts = listings posted there; views = different visitors who opened a listing from that group (?src=g-…);
--   leads = clients who came from a group: the last group visit to the same listing within a day before the request names the group;
--   mine  = the same for the caller's own listings: { "<property id>": { "v": visitors, "l": leads } }.
-- Safe to run again.

create index if not exists property_views_group_idx on public.property_views (created_at) where src like 'g-%';

create or replace function public.group_results() returns table (group_id uuid, posts integer, views integer, leads integer, mine jsonb)
language sql stable security definer set search_path = public as $$
  with g as (
    select id, 'g-' || left(replace(id::text, '-', ''), 10) as src from public.social_groups where auth.uid() is not null
  ), pv as (
    select v.src, v.property_id, v.owner_id, v.visitor from public.property_views v
     where v.src like 'g-%' and v.created_at >= now() - interval '90 days'
  ), ask as ( -- new clients from a group link, and viewings booked there by clients who were already known
    select c.id as client_id, c.property_id, c.created_at from public.clients c
     where c.source = 'Група' and c.property_id is not null and c.created_at >= now() - interval '90 days'
    union all
    select s.client_id, s.property_id, s.created_at from public.showings s
     where s.note like '%живата връзка от публикация в група%' and s.property_id is not null and s.created_at >= now() - interval '90 days'
  ), ld as (
    select distinct x.src, a.property_id, a.client_id, x.owner_id from ask a
     cross join lateral (select v.src, v.owner_id from public.property_views v where v.property_id = a.property_id and v.src like 'g-%'
       and v.created_at <= a.created_at and v.created_at > a.created_at - interval '1 day' order by v.created_at desc limit 1) x
  ), byp as (
    select src, property_id, owner_id, sum(v)::int as v, sum(l)::int as l from (
      select src, property_id, owner_id, count(distinct visitor) as v, 0 as l from pv group by 1, 2, 3
      union all
      select src, property_id, owner_id, 0, count(*) from ld group by 1, 2, 3
    ) t group by 1, 2, 3
  ), r as (
    select src, sum(v)::int as v, sum(l)::int as l,
      jsonb_object_agg(property_id::text, jsonb_build_object('v', v, 'l', l)) filter (where owner_id = auth.uid()) as mine
      from byp group by src
  ), sp as (
    select p.group_id, count(*)::int as n from public.social_posts p
     where p.status = 'posted' and p.posted_at >= now() - interval '90 days' group by 1
  )
  select g.id, coalesce(sp.n, 0), coalesce(r.v, 0), coalesce(r.l, 0), coalesce(r.mine, '{}'::jsonb)
    from g left join sp on sp.group_id = g.id left join r on r.src = g.src
   where sp.n is not null or r.src is not null $$;
revoke all on function public.group_results() from public, anon;
grant execute on function public.group_results() to authenticated;
