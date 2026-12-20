-- 082: world catalog of groups (approved 2026-12-20). Two axes instead of one:
--   place_id   = where the group's members live: world → region → country → (area) → city (table geo_places);
--   area/city  = which properties the group is about (Bulgaria only), unchanged.
-- Two traffic lights instead of who/ads/owner_ok: broker_access and owner_access, each 'ok' | 'admin' | 'no'
-- ("paid" and "only as a reply" count as 'admin': first ask the group admin). Rule evidence: quote, source, who checked, next check.
-- Additive: the old columns (country, who, ads, owner_ok) stay and are still read by Pro/Owner until stage 3.

create table if not exists public.geo_places (
  id text primary key,                         -- readable slug: 'eu', 'de', 'de-berlin', 'bg-varna-area', 'bg-varna'
  kind text not null check (kind in ('world','region','country','area','city')),
  parent_id text references public.geo_places(id) on delete restrict,
  iso text,                                    -- ISO 3166-1 alpha-2 for countries
  name_bg text not null,                       -- Bulgarian name (for Bulgaria = the value used in social_groups.area/city)
  name_ru text not null,
  name_en text not null,
  flag text,
  sort integer not null default 100,
  plan text check (plan is null or plan in ('queued','searching','ready')),   -- coverage plan for the agent (Yavor)
  created_at timestamptz not null default now(),
  constraint geo_places_iso_check check (iso is null or iso ~ '^[A-Z]{2}$')
);
create index if not exists geo_places_parent_idx on public.geo_places(parent_id);
alter table public.geo_places enable row level security;
drop policy if exists "places read" on public.geo_places;
create policy "places read" on public.geo_places for select to authenticated using (true);
drop policy if exists "places admin" on public.geo_places;
create policy "places admin" on public.geo_places for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into public.geo_places (id, kind, parent_id, iso, name_bg, name_ru, name_en, flag, sort, plan) values
('world','world',null,null,'Целият свят','Весь мир','Whole world','🌍',0,null),
('eu','region','world',null,'Европа','Европа','Europe','🇪🇺',10,null),
('me','region','world',null,'Близкият изток','Ближний Восток','Middle East','🌙',20,null),
('bg','country','eu','BG','България','Болгария','Bulgaria','🇧🇬',0,'ready'),
('de','country','eu','DE','Германия','Германия','Germany','🇩🇪',10,'ready'),
('fr','country','eu','FR','Франция','Франция','France','🇫🇷',20,'queued'),
('gb','country','eu','GB','Великобритания','Великобритания','United Kingdom','🇬🇧',30,'queued'),
('il','country','me','IL','Израел','Израиль','Israel','🇮🇱',10,'queued'),
('de-berlin','city','de',null,'Берлин','Берлин','Berlin',null,10,null),
('de-koeln','city','de',null,'Кьолн','Кёльн','Cologne',null,20,null),
('bg-varna-area','area','bg',null,'Варна и областта','Варна и область','Varna region',null,10,null),
('bg-varna','city','bg-varna-area',null,'Варна','Варна','Varna',null,1,null),
('bg-aksakovo','city','bg-varna-area',null,'Аксаково','Аксаково','Aksakovo',null,2,null),
('bg-beloslav','city','bg-varna-area',null,'Белослав','Белослав','Beloslav',null,3,null),
('bg-byala','city','bg-varna-area',null,'Бяла','Бяла','Byala',null,4,null),
('bg-vetrino','city','bg-varna-area',null,'Ветрино','Ветрино','Vetrino',null,5,null),
('bg-valchi-dol','city','bg-varna-area',null,'Вълчи дол','Валчи-Дол','Valchi Dol',null,6,null),
('bg-devnya','city','bg-varna-area',null,'Девня','Девня','Devnya',null,7,null),
('bg-dolni-chiflik','city','bg-varna-area',null,'Долни чифлик','Долни-Чифлик','Dolni Chiflik',null,8,null),
('bg-dalgopol','city','bg-varna-area',null,'Дългопол','Дылгопол','Dalgopol',null,9,null),
('bg-provadia','city','bg-varna-area',null,'Провадия','Провадия','Provadia',null,10,null),
('bg-suvorovo','city','bg-varna-area',null,'Суворово','Суворово','Suvorovo',null,11,null),
('bg-ignatievo','city','bg-varna-area',null,'Игнатиево','Игнатиево','Ignatievo',null,12,null),
('bg-golden-sands','city','bg-varna-area',null,'Златни пясъци','Золотые Пески','Golden Sands',null,13,null),
('bg-st-constantine-and-helena','city','bg-varna-area',null,'Св. Константин и Елена','Св. Константин и Елена','St. Constantine and Helena',null,14,null),
('bg-kamchia','city','bg-varna-area',null,'Камчия','Камчия','Kamchia',null,15,null),
('bg-shkorpilovtsi','city','bg-varna-area',null,'Шкорпиловци','Шкорпиловцы','Shkorpilovtsi',null,16,null),
('bg-staro-oryahovo','city','bg-varna-area',null,'Старо Оряхово','Старо-Оряхово','Staro Oryahovo',null,17,null),
('bg-north-coast','area','bg',null,'Северно крайбрежие','Северное побережье','North coast',null,11,null),
('bg-balchik','city','bg-north-coast',null,'Балчик','Балчик','Balchik',null,1,null),
('bg-albena','city','bg-north-coast',null,'Албена','Албена','Albena',null,2,null),
('bg-kranevo','city','bg-north-coast',null,'Кранево','Кранево','Kranevo',null,3,null),
('bg-kavarna','city','bg-north-coast',null,'Каварна','Каварна','Kavarna',null,4,null),
('bg-shabla','city','bg-north-coast',null,'Шабла','Шабла','Shabla',null,5,null),
('bg-burgas-area','area','bg',null,'Бургас и областта','Бургас и область','Burgas region',null,12,null),
('bg-burgas','city','bg-burgas-area',null,'Бургас','Бургас','Burgas',null,1,null),
('bg-aytos','city','bg-burgas-area',null,'Айтос','Айтос','Aytos',null,2,null),
('bg-kameno','city','bg-burgas-area',null,'Камено','Камено','Kameno',null,3,null),
('bg-karnobat','city','bg-burgas-area',null,'Карнобат','Карнобат','Karnobat',null,4,null),
('bg-malko-tarnovo','city','bg-burgas-area',null,'Малко Търново','Малко-Тырново','Malko Tarnovo',null,5,null),
('bg-nessebar','city','bg-burgas-area',null,'Несебър','Несебр','Nessebar',null,6,null),
('bg-pomorie','city','bg-burgas-area',null,'Поморие','Поморие','Pomorie',null,7,null),
('bg-primorsko','city','bg-burgas-area',null,'Приморско','Приморско','Primorsko',null,8,null),
('bg-ruen','city','bg-burgas-area',null,'Руен','Руен','Ruen',null,9,null),
('bg-sozopol','city','bg-burgas-area',null,'Созопол','Созополь','Sozopol',null,10,null),
('bg-sredets','city','bg-burgas-area',null,'Средец','Средец','Sredets',null,11,null),
('bg-sungurlare','city','bg-burgas-area',null,'Сунгурларе','Сунгурларе','Sungurlare',null,12,null),
('bg-tsarevo','city','bg-burgas-area',null,'Царево','Царево','Tsarevo',null,13,null),
('bg-aheloy','city','bg-burgas-area',null,'Ахелой','Ахелой','Aheloy',null,14,null),
('bg-ahtopol','city','bg-burgas-area',null,'Ахтопол','Ахтопол','Ahtopol',null,15,null),
('bg-balgarovo','city','bg-burgas-area',null,'Българово','Болгарово','Balgarovo',null,16,null),
('bg-kiten','city','bg-burgas-area',null,'Китен','Китен','Kiten',null,17,null),
('bg-lozenets','city','bg-burgas-area',null,'Лозенец','Лозенец','Lozenets',null,18,null),
('bg-obzor','city','bg-burgas-area',null,'Обзор','Обзор','Obzor',null,19,null),
('bg-ravda','city','bg-burgas-area',null,'Равда','Равда','Ravda',null,20,null),
('bg-sveti-vlas','city','bg-burgas-area',null,'Свети Влас','Святой Влас','Sveti Vlas',null,21,null),
('bg-sunny-beach','city','bg-burgas-area',null,'Слънчев бряг','Солнечный Берег','Sunny Beach',null,22,null),
('bg-chernomorets','city','bg-burgas-area',null,'Черноморец','Черноморец','Chernomorets',null,23,null),
('bg-kableshkovo','city','bg-burgas-area',null,'Каблешково','Каблешково','Kableshkovo',null,24,null),
('bg-elenite','city','bg-burgas-area',null,'Елените','Елените','Elenite',null,25,null),
('bg-sinemorets','city','bg-burgas-area',null,'Синеморец','Синеморец','Sinemorets',null,26,null)

on conflict (id) do nothing;

-- Groups: where the members live, two traffic lights, rule evidence.
alter table public.social_groups add column if not exists place_id text references public.geo_places(id) on delete set null;
alter table public.social_groups add column if not exists broker_access text not null default 'ok';
alter table public.social_groups add column if not exists owner_access text not null default 'ok';
alter table public.social_groups add column if not exists rules_quote text;        -- rules in the original language, word for word
alter table public.social_groups add column if not exists rules_src text;          -- where the quote is from: 'about' section, pinned post, admin's reply, URL
alter table public.social_groups add column if not exists rules_by text;           -- who checked: admin | agent | user
alter table public.social_groups add column if not exists rules_conf text;         -- agent's confidence: high | mid | low
alter table public.social_groups add column if not exists recheck_at timestamptz;  -- next rules check
alter table public.social_groups drop constraint if exists social_groups_broker_access_check;
alter table public.social_groups add constraint social_groups_broker_access_check check (broker_access in ('ok','admin','no'));
alter table public.social_groups drop constraint if exists social_groups_owner_access_check;
alter table public.social_groups add constraint social_groups_owner_access_check check (owner_access in ('ok','admin','no'));
alter table public.social_groups drop constraint if exists social_groups_rules_by_check;
alter table public.social_groups add constraint social_groups_rules_by_check check (rules_by is null or rules_by in ('admin','agent','user'));
alter table public.social_groups drop constraint if exists social_groups_rules_conf_check;
alter table public.social_groups add constraint social_groups_rules_conf_check check (rules_conf is null or rules_conf in ('high','mid','low'));
create index if not exists social_groups_place_idx on public.social_groups(place_id);

-- Candidates get the same fields, so the agent fills everything before the admin says yes.
alter table public.social_group_candidates add column if not exists place_id text references public.geo_places(id) on delete set null;
alter table public.social_group_candidates add column if not exists broker_access text check (broker_access is null or broker_access in ('ok','admin','no'));
alter table public.social_group_candidates add column if not exists owner_access text check (owner_access is null or owner_access in ('ok','admin','no'));
alter table public.social_group_candidates add column if not exists rules_quote text;
alter table public.social_group_candidates add column if not exists rules_src text;
alter table public.social_group_candidates add column if not exists rules_conf text check (rules_conf is null or rules_conf in ('high','mid','low'));
alter table public.social_group_candidates add column if not exists found_by text;   -- 'yavor' for the agent

-- Traffic lights from the old fields (only rows not touched yet: both lights still at the default).
update public.social_groups set
  broker_access = case when who = 'owners' then 'no' when coalesce(ads,'ok') = 'ok' then 'ok' when ads = 'no' then 'no' else 'admin' end,
  owner_access  = case when coalesce(ads,'ok') = 'ok' or owner_ok then 'ok' when ads = 'no' then 'no' else 'admin' end
 where broker_access = 'ok' and owner_access = 'ok';

-- Where the members live.
-- 1) Groups for buyers in Germany: Russian speakers in Germany and Germans planning to move ("Auswandern nach Bulgarien").
update public.social_groups set place_id = 'de-berlin' where place_id is null and lower(url) = 'facebook.com/groups/610800747174137';
update public.social_groups set place_id = 'de-koeln'  where place_id is null and lower(url) = 'facebook.com/groups/285130706316971';
update public.social_groups set place_id = 'de' where place_id is null and country = 'DE' and city is null and area = 'Вся България'
   and coalesce(name,'') !~* '(deutsche\s+in|community\s+in\s+bulgarien|wohnen)';
-- 2) Everything else lives in Bulgaria: the city, else the area, else the country.
update public.social_groups g set place_id = p.id from public.geo_places p
 where g.place_id is null and g.city is not null and p.kind = 'city' and p.name_bg = g.city and p.id like 'bg-%';
update public.social_groups g set place_id = p.id from public.geo_places p
 where g.place_id is null and g.area is not null and p.kind = 'area' and p.name_bg = g.area;
update public.social_groups set place_id = 'bg' where place_id is null;

-- Rule evidence for the 42 groups checked by hand on 2026-12-18.
update public.social_groups set rules_by = 'admin', rules_src = coalesce(rules_src, 'Раздел «About» на групата'), recheck_at = coalesce(rules_at, now()) + interval '30 days'
 where rules_at is not null and rules_by is null;

-- Catalog tree with counts for the super-admin (one call instead of counting in the browser).
create or replace function public.admin_place_tree() returns table (
  id text, kind text, parent_id text, iso text, name_ru text, name_bg text, name_en text, flag text, sort integer, plan text,
  groups integer, broker_ok integer, owner_ok integer, via_admin integer, recheck integer, candidates integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  return query
  select p.id, p.kind, p.parent_id, p.iso, p.name_ru, p.name_bg, p.name_en, p.flag, p.sort, p.plan,
    count(g.id)::int,
    count(g.id) filter (where g.enabled and g.broker_access = 'ok')::int,
    count(g.id) filter (where g.enabled and g.owner_access = 'ok')::int,
    count(g.id) filter (where g.enabled and (g.broker_access = 'admin' or g.owner_access = 'admin'))::int,
    count(g.id) filter (where g.enabled and g.recheck_at < now())::int,
    (select count(*) from public.social_group_candidates c where c.place_id = p.id and c.status = 'new')::int
  from public.geo_places p left join public.social_groups g on g.place_id = p.id
  group by p.id order by p.sort, p.name_ru;
end $$;
revoke all on function public.admin_place_tree() from public, anon;
grant execute on function public.admin_place_tree() to authenticated;

select place_id, broker_access, owner_access, count(*) from public.social_groups group by 1,2,3 order by 1,2,3;
