-- 112: a daily limit of posts per group, shared by all Ogledko users (assets/og-promo.js, assets/social-groups.js quota).
-- social_groups.daily_max = posts a day from everybody together; null = by size: up to 2 000 members 1, from 50 000 members 5, otherwise 3.
-- group_today() = what already went to each group today (Sofia time): no names, only numbers.
--   n    = posts of all users (posted or waiting for the group admin) plus groups another user has opened in the last 30 minutes;
--   team = a colleague from my agency has posted there today (one post per agency per group per day).
-- Safe to run again.

alter table public.social_groups add column if not exists daily_max smallint;
alter table public.social_groups drop constraint if exists social_groups_daily_max_check;
alter table public.social_groups add constraint social_groups_daily_max_check check (daily_max between 1 and 50);

create index if not exists social_posts_posted_at_idx on public.social_posts (posted_at);

create or replace function public.group_today() returns table (group_id uuid, n integer, team boolean)
language sql stable security definer set search_path = public as $$
  with s as (
    select p.group_id, p.owner_id, p.status from public.social_posts p
     where auth.uid() is not null and p.posted_at >= (date_trunc('day', now() at time zone 'Europe/Sofia') at time zone 'Europe/Sofia')
       and (p.status in ('posted', 'pending')
         or (p.status = 'opened' and p.owner_id <> auth.uid() and p.posted_at > now() - interval '30 minutes'))
  )
  select s.group_id, count(*)::int,
    bool_or(s.owner_id <> auth.uid() and s.status <> 'opened' and exists (
      select 1 from public.agency_members a join public.agency_members b on b.agency_id = a.agency_id
       where a.user_id = auth.uid() and b.user_id = s.owner_id))
  from s group by s.group_id $$;
revoke all on function public.group_today() from public, anon;
grant execute on function public.group_today() to authenticated;
