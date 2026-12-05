-- Огледко Build, шаг 7 (2026-12-05): цены и промоции.
-- Additive only.
-- 1) Bulk price change for a selection of units (+/- %, +/- €, +/- €/m², set €/m²) with rounding and a reason
--    that goes into the price history (dev_unit_prices.reason).
-- 2) Promotions: −%, −€, −€/m² or a gift, for a date range, for chosen blocks / types / floors / sea view / units.
--    Promotions do not stack: each unit gets the one with the biggest discount. The list price stays as it is;
--    brokers (Pro «Новострой») and the portal see the promo price and the old price crossed out.

-- 1. Price history reason
alter table public.dev_unit_prices add column if not exists reason text check (length(reason) <= 120);

create or replace function public.dev_unit_price_log() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r text := nullif(current_setting('ogledko.price_reason', true), '');
begin
  if tg_op = 'INSERT' then
    if new.price is not null then
      insert into public.dev_unit_prices(unit_id, project_id, price, old_price, reason) values (new.id, new.project_id, new.price, null, r);
    end if;
  elsif new.price is distinct from old.price then
    insert into public.dev_unit_prices(unit_id, project_id, price, old_price, reason) values (new.id, new.project_id, new.price, old.price, r);
  end if;
  return null;
end $$;

-- 2. Bulk price change (the owner only). Contract / sold units keep their price.
create or replace function public.dev_bulk_price(p_project uuid, p_units uuid[], p_mode text, p_value numeric,
  p_round int default 100, p_reason text default null)
returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.dev_mine(p_project) then raise exception 'Няма достъп'; end if;
  if p_mode not in ('pct','eur','m2','set_m2') or p_value is null then raise exception 'Невалидна промяна на цената'; end if;
  if p_mode = 'pct' and (p_value < -50 or p_value > 100) then raise exception 'Процентът трябва да е между −50 и +100'; end if;
  if p_mode = 'set_m2' and p_value <= 0 then raise exception 'Посочете цена на м²'; end if;
  if coalesce(p_round, 0) not in (1, 10, 50, 100, 500, 1000) then p_round := 100; end if;
  if coalesce(cardinality(p_units), 0) = 0 then return 0; end if;
  perform set_config('ogledko.price_reason', left(coalesce(nullif(trim(p_reason), ''), 'Масова промяна'), 120), true);
  update public.dev_units u set price = greatest(0, round((case p_mode
      when 'pct' then u.price * (1 + p_value / 100)
      when 'eur' then u.price + p_value
      when 'm2' then u.price + p_value * u.area
      else p_value * u.area end) / p_round) * p_round)
  where u.project_id = p_project and u.id = any(p_units) and u.status in ('free','reserved','hidden')
    and (case when p_mode = 'set_m2' then u.area is not null when p_mode = 'm2' then u.area is not null and u.price is not null else u.price is not null end);
  get diagnostics n = row_count;
  perform set_config('ogledko.price_reason', '', true);
  return n;
end $$;

-- 3. Promotions
create table if not exists public.dev_promos (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  name_ru text check (length(name_ru) <= 80),
  name_en text check (length(name_en) <= 80),
  kind text not null check (kind in ('pct','eur','m2','gift')),
  value numeric(12,2) not null default 0 check (value >= 0),
  gift text check (length(gift) <= 120),
  gift_ru text check (length(gift_ru) <= 120),
  gift_en text check (length(gift_en) <= 120),
  starts_on date not null default current_date,
  ends_on date,
  buildings uuid[] not null default '{}',        -- empty = all blocks
  kinds text[] not null default '{}',            -- empty = all types
  floor_min int check (floor_min between -5 and 80),
  floor_max int check (floor_max between -5 and 80),
  sea_only boolean not null default false,
  units uuid[] not null default '{}',            -- empty = by the filters above
  on_portal boolean not null default true,
  for_brokers boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on),
  check (kind <> 'pct' or value <= 50),
  check (kind <> 'gift' or length(coalesce(gift, '')) > 0),
  check (kind = 'gift' or value > 0)
);
create index if not exists dev_promos_project_idx on public.dev_promos(project_id, active);
alter table public.dev_promos enable row level security;
drop policy if exists "dev promos own" on public.dev_promos;
create policy "dev promos own" on public.dev_promos for all to authenticated
  using (public.dev_mine(project_id)) with check (public.dev_mine(project_id));
revoke all on public.dev_promos from anon;
grant select, insert, update, delete on public.dev_promos to authenticated;

-- Helpers (called from the security definer functions below, not by clients)
create or replace function public.dev_promo_match(x public.dev_promos, u public.dev_units) returns boolean
language sql stable set search_path = '' as $$
  select x.active and x.project_id = u.project_id and x.starts_on <= current_date and (x.ends_on is null or x.ends_on >= current_date)
    and (cardinality(x.units) = 0 or u.id = any(x.units))
    and (cardinality(x.buildings) = 0 or u.building_id = any(x.buildings))
    and (cardinality(x.kinds) = 0 or u.kind = any(x.kinds))
    and (x.floor_min is null or u.floor >= x.floor_min) and (x.floor_max is null or u.floor <= x.floor_max)
    and (not x.sea_only or u.sea_view)
$$;
create or replace function public.dev_promo_off(x public.dev_promos, u public.dev_units) returns numeric
language sql immutable set search_path = '' as $$
  select case when u.price is null then 0 else least(u.price, round(case x.kind
    when 'pct' then u.price * x.value / 100 when 'eur' then x.value when 'm2' then x.value * coalesce(u.area, 0) else 0 end)) end
$$;
-- Best promotion for a unit; p_scope: 'portal' | 'broker' | 'all'
create or replace function public.dev_unit_promo(u public.dev_units, p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', x.id, 'name', x.name, 'name_ru', x.name_ru, 'name_en', x.name_en, 'kind', x.kind, 'value', x.value,
      'gift', x.gift, 'gift_ru', x.gift_ru, 'gift_en', x.gift_en, 'ends_on', x.ends_on,
      'off', public.dev_promo_off(x, u), 'price', u.price - public.dev_promo_off(x, u))
  from public.dev_promos x
  where x.project_id = u.project_id and u.status in ('free','reserved') and public.dev_promo_match(x, u)
    and (p_scope <> 'portal' or x.on_portal) and (p_scope <> 'broker' or x.for_brokers)
  order by public.dev_promo_off(x, u) desc, x.created_at desc
  limit 1
$$;
-- Active promotions of a project for a scope (banner on the portal / broker page)
create or replace function public.dev_project_promos(p_project uuid, p_scope text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'name_ru', x.name_ru, 'name_en', x.name_en, 'kind', x.kind, 'value', x.value,
      'gift', x.gift, 'gift_ru', x.gift_ru, 'gift_en', x.gift_en, 'ends_on', x.ends_on,
      'units', (select count(*) from public.dev_units u where u.project_id = x.project_id and u.status = 'free' and public.dev_promo_match(x, u)))
    order by x.created_at), '[]'::jsonb)
  from public.dev_promos x
  where x.project_id = p_project and x.active and x.starts_on <= current_date and (x.ends_on is null or x.ends_on >= current_date)
    and (p_scope <> 'portal' or x.on_portal) and (p_scope <> 'broker' or x.for_brokers)
$$;

-- 4. Brokers: the board now carries the promo per unit and the active promotions
create or replace function public.dev_broker_board(p_project uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not public.dev_is_partner(p_project) then raise exception 'Няма достъп'; end if;
  perform public.dev_expire_reservations();
  perform public.dev_expire_leads();
  return jsonb_build_object(
    'project', (select jsonb_build_object('id', p.id, 'name', p.name, 'city', p.city, 'district', p.district, 'address', p.address, 'company', p.company,
        'stage', p.stage, 'act14_on', p.act14_on, 'act15_on', p.act15_on, 'act16_on', p.act16_on, 'pay_plan', p.pay_plan,
        'broker_pct', p.broker_pct, 'broker_bonus', p.broker_bonus, 'fix_days', p.fix_days, 'broker_res_hours', p.broker_res_hours)
      from public.dev_projects p where p.id = p_project),
    'promos', public.dev_project_promos(p_project, 'broker'),
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'floors', b.floors, 'entrances', b.entrances) order by b.sort, b.created_at)
      from public.dev_buildings b where b.project_id = p_project), '[]'::jsonb),
    'units', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'building_id', u.building_id, 'entrance', u.entrance, 'floor', u.floor, 'num', u.num,
        'kind', u.kind, 'area', u.area, 'common_area', u.common_area, 'terrace', u.terrace, 'exposure', u.exposure, 'sea_view', u.sea_view,
        'price', u.price, 'status', u.status, 'sort', u.sort, 'promo', public.dev_unit_promo(u, 'broker')))
      from public.dev_units u where u.project_id = p_project and u.status <> 'hidden'), '[]'::jsonb),
    'leads', coalesce((select jsonb_agg(to_jsonb(l) - 'phone_key' order by l.created_at desc)
      from public.dev_leads l where l.project_id = p_project and l.broker_id = me), '[]'::jsonb),
    'reservations', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'unit_id', r.unit_id, 'client_name', r.client_name, 'lead_id', r.lead_id,
        'expires_at', r.expires_at, 'status', r.status, 'created_at', r.created_at, 'closed_at', r.closed_at) order by r.created_at desc)
      from public.dev_reservations r where r.project_id = p_project and r.broker_id = me and (r.status = 'active' or r.closed_at > now() - interval '60 days')), '[]'::jsonb)
  );
end $$;

-- 5. Portal: promo price for free units, promotions banner, «from» with promotions, badge in the catalogue
create or replace function public.dev_public_projects() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x order by x->>'published_at' desc), '[]'::jsonb) from (
    select jsonb_build_object('slug', p.slug, 'name', p.name, 'city', p.city, 'district', p.district, 'company', p.company,
      'stage', p.stage, 'act16_on', p.act16_on, 'pay_plan', p.pay_plan, 'sea_m', p.sea_m, 'features', p.features,
      'cover', public.dev_photo_url(p.photos->>0), 'published_at', p.published_at,
      'free', (select count(*) from public.dev_units u where u.project_id = p.id and u.status = 'free'),
      'units', (select count(*) from public.dev_units u where u.project_id = p.id and u.status <> 'hidden'),
      'from', (select min(coalesce((public.dev_unit_promo(u, 'portal')->>'price')::numeric, u.price)) from public.dev_units u where u.project_id = p.id and u.status = 'free'),
      'promos', public.dev_project_promos(p.id, 'portal'),
      'kinds', (select coalesce(jsonb_agg(distinct u.kind), '[]'::jsonb) from public.dev_units u where u.project_id = p.id and u.status = 'free')) as x
    from public.dev_projects p where p.is_public and p.slug is not null
  ) s;
$$;

create or replace function public.dev_public_project(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.dev_projects;
begin
  select * into p from public.dev_projects where slug = lower(p_slug) and is_public;
  if p.id is null then return null; end if;
  return jsonb_build_object(
    'project', jsonb_build_object('id', p.id, 'slug', p.slug, 'name', p.name, 'city', p.city, 'district', p.district, 'company', p.company,
      'stage', p.stage, 'act14_on', p.act14_on, 'act15_on', p.act15_on, 'act16_on', p.act16_on, 'pay_plan', p.pay_plan,
      'about', p.about, 'about_ru', p.about_ru, 'about_en', p.about_en, 'features', p.features, 'sea_m', p.sea_m,
      'photos', (select coalesce(jsonb_agg(public.dev_photo_url(v)), '[]'::jsonb) from jsonb_array_elements_text(p.photos) v)),
    'promos', public.dev_project_promos(p.id, 'portal'),
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'floors', b.floors, 'entrances', b.entrances) order by b.sort, b.created_at)
      from public.dev_buildings b where b.project_id = p.id), '[]'::jsonb),
    'units', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'building_id', u.building_id, 'entrance', u.entrance, 'floor', u.floor, 'num', u.num,
        'kind', u.kind, 'area', u.area, 'terrace', u.terrace, 'exposure', u.exposure, 'sea_view', u.sea_view, 'sort', u.sort,
        'status', case when u.status = 'free' then 'free' else 'taken' end,
        'price', case when u.status = 'free' then u.price end,
        'promo', case when u.status = 'free' then public.dev_unit_promo(u, 'portal') end))
      from public.dev_units u where u.project_id = p.id and u.status <> 'hidden'), '[]'::jsonb));
end $$;

-- 6. Grants: helpers are internal; bulk change for signed-in owners; public functions unchanged
revoke execute on function public.dev_promo_match(public.dev_promos, public.dev_units) from public, anon, authenticated;
revoke execute on function public.dev_promo_off(public.dev_promos, public.dev_units) from public, anon, authenticated;
revoke execute on function public.dev_unit_promo(public.dev_units, text) from public, anon, authenticated;
revoke execute on function public.dev_project_promos(uuid, text) from public, anon, authenticated;
revoke execute on function public.dev_bulk_price(uuid, uuid[], text, numeric, int, text) from public, anon;
grant execute on function public.dev_bulk_price(uuid, uuid[], text, numeric, int, text) to authenticated;
revoke execute on function public.dev_public_projects() from public;
revoke execute on function public.dev_public_project(text) from public;
grant execute on function public.dev_public_projects() to anon, authenticated;
grant execute on function public.dev_public_project(text) to anon, authenticated;
