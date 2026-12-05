-- Огледко Build, шаг 8 (2026-12-05): Рада проекта.
-- Additive only. An AI consultant on the public project page (/novo/<slug>/) answers buyers in their language from the
-- project data (free units, prices with promotions, stages, payment plan) and the developer's own notes and FAQ,
-- suggests concrete units and collects a request. The developer switches it on/off, writes notes/FAQ, tests it in the
-- cabinet and reads the chats. The edge function «build-rada» (service role) writes chats and requests.

alter table public.dev_projects
  add column if not exists rada_on boolean not null default true,
  add column if not exists rada_greeting text check (length(rada_greeting) <= 300),
  add column if not exists rada_notes text check (length(rada_notes) <= 4000),          -- facts for Рада: fees, parking, bank loans…
  add column if not exists rada_faq jsonb not null default '[]'::jsonb;                 -- [{q, a}], up to 30

-- Chats on the project page (one row per visitor conversation)
create table if not exists public.dev_rada_chats (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  visitor text check (length(visitor) <= 64),
  lang text check (length(lang) <= 8),
  msgs jsonb not null default '[]'::jsonb,         -- [{r:'u'|'a', t, at}]
  n int not null default 0,                        -- visitor messages
  units uuid[] not null default '{}',              -- units Рада suggested
  inquiry_id uuid references public.dev_inquiries(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists dev_rada_chats_project_idx on public.dev_rada_chats(project_id, updated_at desc);
alter table public.dev_rada_chats enable row level security;
drop policy if exists "dev rada chats owner read" on public.dev_rada_chats;
create policy "dev rada chats owner read" on public.dev_rada_chats for select to authenticated using (public.dev_mine(project_id));
revoke all on public.dev_rada_chats from anon;
revoke insert, update, delete on public.dev_rada_chats from authenticated;
grant select on public.dev_rada_chats to authenticated;

-- Requests from Рада are marked
alter table public.dev_inquiries
  add column if not exists source text not null default 'form' check (source in ('form','rada')),
  add column if not exists chat_id uuid references public.dev_rada_chats(id) on delete set null;

-- Context for the function (service role only): same shape as dev_public_project, also for unpublished projects
-- (the owner's test chat). Promotions with the portal scope.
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
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'floors', b.floors) order by b.sort, b.created_at)
      from public.dev_buildings b where b.project_id = p.id), '[]'::jsonb),
    'units', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'building_id', u.building_id, 'entrance', u.entrance, 'floor', u.floor, 'num', u.num,
        'kind', u.kind, 'area', u.area, 'terrace', u.terrace, 'exposure', u.exposure, 'sea_view', u.sea_view, 'status', 'free', 'price', u.price,
        'promo', public.dev_unit_promo(u, 'portal')) order by u.floor desc, u.num)
      from public.dev_units u where u.project_id = p.id and u.status = 'free'), '[]'::jsonb));
end $$;
revoke execute on function public.dev_rada_context(uuid) from public, anon, authenticated;

-- The public page needs to know whether Рада is on and her greeting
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
      'photos', (select coalesce(jsonb_agg(public.dev_photo_url(v)), '[]'::jsonb) from jsonb_array_elements_text(p.photos) v),
      'rada', p.rada_on, 'rada_greeting', p.rada_greeting),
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
revoke execute on function public.dev_public_project(text) from public;
grant execute on function public.dev_public_project(text) to anon, authenticated;
