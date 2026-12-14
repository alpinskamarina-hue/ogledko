-- 059: who may post in a group. 'owners' = only private owners ("без посредник", "само собственици"): brokers do not see such groups.
alter table public.social_groups add column if not exists who text not null default 'all';
alter table public.social_groups drop constraint if exists social_groups_who_check;
alter table public.social_groups add constraint social_groups_who_check check (who in ('all','owners'));
update public.social_groups set who = 'owners'
 where who = 'all' and coalesce(name,'') || ' ' || coalesce(rules,'') ~* '(без\s*посредни|без\s*брокер|без\s*агенц|без\s*комисион|само\s*собственици|от\s*собственици|от\s*собственик|без\s*посредник|только\s*собственник|owners?\s*only|no\s*agents|no\s*brokers)';
select who, count(*) from public.social_groups group by who;
