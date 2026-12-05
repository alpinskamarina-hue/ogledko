-- Огледко Build, шаг 9 (2026-12-05): ход на строежа (construction feed).
-- Additive only. The developer posts updates with photos (whole project or one block), marks block readiness in %,
-- and records acts. Updates go to the portal page, to partner brokers and (step 10) to buyers; Рада knows the last ones.

alter table public.dev_buildings
  add column if not exists progress int not null default 0 check (progress between 0 and 100),
  add column if not exists progress_at timestamptz;

create table if not exists public.dev_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  building_id uuid references public.dev_buildings(id) on delete set null,   -- null = whole project
  kind text not null default 'progress' check (kind in ('progress','act','news')),
  act text check (act in ('a14','a15','a16')),                              -- for kind 'act'
  title text not null check (length(title) between 1 and 140),
  title_ru text check (length(title_ru) <= 140),
  title_en text check (length(title_en) <= 140),
  body text check (length(body) <= 3000),
  body_ru text check (length(body_ru) <= 3000),
  body_en text check (length(body_en) <= 3000),
  photos jsonb not null default '[]'::jsonb check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 12),
  progress int check (progress between 0 and 100),                           -- block readiness at this date
  happened_on date not null default current_date,
  audience text not null default 'public' check (audience in ('public','brokers','buyers')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dev_updates_project_idx on public.dev_updates(project_id, happened_on desc, created_at desc);
alter table public.dev_updates enable row level security;
drop policy if exists "dev updates owner" on public.dev_updates;
create policy "dev updates owner" on public.dev_updates for all to authenticated
  using (public.dev_mine(project_id)) with check (public.dev_mine(project_id));
revoke all on public.dev_updates from anon;
grant select, insert, update, delete on public.dev_updates to authenticated;

-- A block's readiness follows the newest update that sets it
create or replace function public.dev_update_progress_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.building_id is not null and new.progress is not null then
    update public.dev_buildings b set progress = new.progress, progress_at = now()
     where b.id = new.building_id and b.project_id = new.project_id
       and not exists (select 1 from public.dev_updates u where u.building_id = new.building_id and u.progress is not null
                         and u.id <> new.id and u.happened_on > new.happened_on);
  end if;
  return new;
end $$;
revoke execute on function public.dev_update_progress_sync() from public, anon, authenticated;
drop trigger if exists dev_update_progress on public.dev_updates;
create trigger dev_update_progress after insert or update of progress, happened_on, building_id on public.dev_updates
  for each row execute function public.dev_update_progress_sync();

-- Feed item as JSON (photos as public URLs)
create or replace function public.dev_update_json(u public.dev_updates) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', u.id, 'building_id', u.building_id, 'kind', u.kind, 'act', u.act,
    'title', u.title, 'title_ru', u.title_ru, 'title_en', u.title_en, 'body', u.body, 'body_ru', u.body_ru, 'body_en', u.body_en,
    'photos', (select coalesce(jsonb_agg(public.dev_photo_url(v)), '[]'::jsonb) from jsonb_array_elements_text(u.photos) v),
    'progress', u.progress, 'happened_on', u.happened_on, 'audience', u.audience);
$$;
revoke execute on function public.dev_update_json(public.dev_updates) from public, anon, authenticated;

-- Portal: public updates + block readiness of a published project
create or replace function public.dev_public_updates(p_slug text, p_limit int default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.dev_projects;
begin
  select * into p from public.dev_projects where slug = lower(p_slug) and is_public;
  if p.id is null then return null; end if;
  return jsonb_build_object(
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'progress', b.progress, 'progress_at', b.progress_at) order by b.sort, b.created_at)
      from public.dev_buildings b where b.project_id = p.id), '[]'::jsonb),
    'updates', coalesce((select jsonb_agg(public.dev_update_json(u) order by u.happened_on desc, u.created_at desc)
      from (select * from public.dev_updates where project_id = p.id and audience = 'public'
             order by happened_on desc, created_at desc limit least(greatest(coalesce(p_limit, 30), 1), 60)) u), '[]'::jsonb));
end $$;
revoke execute on function public.dev_public_updates(text, int) from public;
grant execute on function public.dev_public_updates(text, int) to anon, authenticated;

-- Partner brokers: public + broker-only updates
create or replace function public.dev_broker_updates(p_project uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.dev_is_partner(p_project) then raise exception 'Няма достъп'; end if;
  return jsonb_build_object(
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'progress', b.progress, 'progress_at', b.progress_at) order by b.sort, b.created_at)
      from public.dev_buildings b where b.project_id = p_project), '[]'::jsonb),
    'updates', coalesce((select jsonb_agg(public.dev_update_json(u) order by u.happened_on desc, u.created_at desc)
      from (select * from public.dev_updates where project_id = p_project and audience in ('public','brokers')
             order by happened_on desc, created_at desc limit 40) u), '[]'::jsonb));
end $$;
revoke execute on function public.dev_broker_updates(uuid) from public, anon;
grant execute on function public.dev_broker_updates(uuid) to authenticated;

-- Рада knows block readiness and the last public updates
create or replace function public.dev_rada_context(p_project uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.dev_projects;
begin
  select * into p from public.dev_projects where id = p_project;
  if p.id is null then return null; end if;
  return jsonb_build_object(
    'project', jsonb_build_object('id', p.id, 'slug', p.slug, 'name', p.name, 'city', p.city, 'district', p.district, 'company', p.company,
      'stage', p.stage, 'act14_on', p.act14_on, 'act15_on', p.act15_on, 'act16_on', p.act16_on, 'pay_plan', p.pay_plan,
      'about', p.about, 'about_ru', p.about_ru, 'about_en', p.about_en, 'features', p.features, 'sea_m', p.sea_m,
      'rada', p.rada_on, 'rada_greeting', p.rada_greeting),
    'promos', public.dev_project_promos(p.id, 'portal'),
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'floors', b.floors, 'progress', b.progress) order by b.sort, b.created_at)
      from public.dev_buildings b where b.project_id = p.id), '[]'::jsonb),
    'updates', coalesce((select jsonb_agg(jsonb_build_object('on', u.happened_on, 'building_id', u.building_id, 'title', u.title, 'body', left(u.body, 400), 'progress', u.progress)
        order by u.happened_on desc, u.created_at desc)
      from (select * from public.dev_updates where project_id = p.id and audience = 'public' order by happened_on desc, created_at desc limit 3) u), '[]'::jsonb),
    'units', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'building_id', u.building_id, 'entrance', u.entrance, 'floor', u.floor, 'num', u.num,
        'kind', u.kind, 'area', u.area, 'terrace', u.terrace, 'exposure', u.exposure, 'sea_view', u.sea_view, 'status', 'free', 'price', u.price,
        'promo', public.dev_unit_promo(u, 'portal')) order by u.floor desc, u.num)
      from public.dev_units u where u.project_id = p.id and u.status = 'free'), '[]'::jsonb));
end $$;
revoke execute on function public.dev_rada_context(uuid) from public, anon, authenticated;
