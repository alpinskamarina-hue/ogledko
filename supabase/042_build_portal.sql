-- Огледко Build, шаг 4 (2026-12-05): страница проекта на портале.
-- Additive only. The developer publishes a project (slug, description in BG/RU/EN, features, photos, distance to the sea).
-- Anyone can read published projects through two anon functions that expose only safe fields: no notes, no client names,
-- prices only for available units. Buyers leave an inquiry through an anon function with rate limits; inquiries appear in
-- the developer's cabinet.

alter table public.dev_projects
  add column if not exists is_public boolean not null default false,
  add column if not exists slug text,
  add column if not exists about text check (length(about) <= 4000),
  add column if not exists about_ru text check (length(about_ru) <= 4000),
  add column if not exists about_en text check (length(about_en) <= 4000),
  add column if not exists features text[] not null default '{}',
  add column if not exists sea_m int check (sea_m between 0 and 100000),
  add column if not exists photos jsonb not null default '[]'::jsonb,       -- ["<owner>/<project>/<file>.jpg", …], first = cover
  add column if not exists contact_phone text check (length(contact_phone) <= 40),
  add column if not exists published_at timestamptz;
create unique index if not exists dev_projects_slug_key on public.dev_projects(slug) where slug is not null;
alter table public.dev_projects drop constraint if exists dev_projects_slug_check;
alter table public.dev_projects add constraint dev_projects_slug_check check (slug is null or slug ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$');

-- Public bucket for project photos: <owner id>/<project id>/<file>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('build', 'build', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "build own insert" on storage.objects;
create policy "build own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'build' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "build own update" on storage.objects;
create policy "build own update" on storage.objects for update to authenticated
  using (bucket_id = 'build' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "build own delete" on storage.objects;
create policy "build own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'build' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Inquiries from the portal
create table if not exists public.dev_inquiries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  unit_id uuid references public.dev_units(id) on delete set null,
  name text not null check (length(name) between 1 and 120),
  contact text not null check (length(contact) between 3 and 120),       -- phone / WhatsApp / Telegram
  email text check (length(email) <= 120),
  channel text check (channel in ('phone','whatsapp','viber','telegram','email')),
  message text check (length(message) <= 2000),
  lang text check (lang in ('bg','ru','en')),
  visitor text check (length(visitor) <= 64),
  status text not null default 'new' check (status in ('new','work','done')),
  created_at timestamptz not null default now()
);
create index if not exists dev_inquiries_project_idx on public.dev_inquiries(project_id, created_at desc);
alter table public.dev_inquiries enable row level security;
drop policy if exists "dev inquiries owner read" on public.dev_inquiries;
create policy "dev inquiries owner read" on public.dev_inquiries for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev inquiries owner update" on public.dev_inquiries;
create policy "dev inquiries owner update" on public.dev_inquiries for update to authenticated using (public.dev_mine(project_id)) with check (public.dev_mine(project_id));
revoke all on public.dev_inquiries from anon;
grant select on public.dev_inquiries to authenticated;
grant update (status) on public.dev_inquiries to authenticated;

create or replace function public.dev_photo_url(p text) returns text
language sql immutable set search_path = '' as $$ select case when p is null then null else '/storage/v1/object/public/build/' || p end $$;

-- Catalogue of published projects (portal /novo/)
create or replace function public.dev_public_projects() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x order by x->>'published_at' desc), '[]'::jsonb) from (
    select jsonb_build_object('slug', p.slug, 'name', p.name, 'city', p.city, 'district', p.district, 'company', p.company,
      'stage', p.stage, 'act16_on', p.act16_on, 'pay_plan', p.pay_plan, 'sea_m', p.sea_m, 'features', p.features,
      'cover', public.dev_photo_url(p.photos->>0), 'published_at', p.published_at,
      'free', (select count(*) from public.dev_units u where u.project_id = p.id and u.status = 'free'),
      'units', (select count(*) from public.dev_units u where u.project_id = p.id and u.status <> 'hidden'),
      'from', (select min(price) from public.dev_units u where u.project_id = p.id and u.status = 'free'),
      'kinds', (select coalesce(jsonb_agg(distinct u.kind), '[]'::jsonb) from public.dev_units u where u.project_id = p.id and u.status = 'free')) as x
    from public.dev_projects p where p.is_public and p.slug is not null
  ) s;
$$;

-- One published project with its units (safe fields only)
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
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'floors', b.floors, 'entrances', b.entrances) order by b.sort, b.created_at)
      from public.dev_buildings b where b.project_id = p.id), '[]'::jsonb),
    'units', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'building_id', u.building_id, 'entrance', u.entrance, 'floor', u.floor, 'num', u.num,
        'kind', u.kind, 'area', u.area, 'terrace', u.terrace, 'exposure', u.exposure, 'sea_view', u.sea_view, 'sort', u.sort,
        'status', case when u.status = 'free' then 'free' else 'taken' end,
        'price', case when u.status = 'free' then u.price end))
      from public.dev_units u where u.project_id = p.id and u.status <> 'hidden'), '[]'::jsonb));
end $$;

-- Inquiry from the portal (anon). Limits: 3 per contact per project per day, 40 per project per hour.
create or replace function public.dev_public_inquiry(p_project uuid, p_name text, p_contact text, p_channel text default null,
  p_email text default null, p_message text default null, p_unit uuid default null, p_lang text default null, p_visitor text default null)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare k text := lower(regexp_replace(coalesce(p_contact, ''), '[^0-9A-Za-z@_]', '', 'g'));
begin
  if not exists (select 1 from public.dev_projects where id = p_project and is_public) then raise exception 'not found'; end if;
  if coalesce(trim(p_name), '') = '' or length(k) < 4 then raise exception 'name and contact required'; end if;
  if p_unit is not null and not exists (select 1 from public.dev_units where id = p_unit and project_id = p_project) then p_unit := null; end if;
  if (select count(*) from public.dev_inquiries where project_id = p_project and created_at > now() - interval '1 day'
      and lower(regexp_replace(contact, '[^0-9A-Za-z@_]', '', 'g')) = k) >= 3 then raise exception 'rate limit'; end if;
  if (select count(*) from public.dev_inquiries where project_id = p_project and created_at > now() - interval '1 hour') >= 40 then raise exception 'rate limit'; end if;
  insert into public.dev_inquiries(project_id, unit_id, name, contact, channel, email, message, lang, visitor)
  values (p_project, p_unit, left(trim(p_name), 120), left(trim(p_contact), 120),
    case when p_channel in ('phone','whatsapp','viber','telegram','email') then p_channel end,
    nullif(left(trim(coalesce(p_email, '')), 120), ''), nullif(left(trim(coalesce(p_message, '')), 2000), ''),
    case when p_lang in ('bg','ru','en') then p_lang end, left(p_visitor, 64));
  return true;
end $$;

-- Publish / unpublish with a slug check (the owner only)
create or replace function public.dev_publish(p_project uuid, p_slug text, p_on boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare s text := lower(trim(p_slug));
begin
  if not public.dev_mine(p_project) then raise exception 'Няма достъп'; end if;
  if p_on then
    if s is null or s !~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$' then raise exception 'Адресът е от латински букви, цифри и тире (3–60 знака)'; end if;
    if exists (select 1 from public.dev_projects where slug = s and id <> p_project) then raise exception 'Този адрес вече е зает'; end if;
    update public.dev_projects set slug = s, is_public = true, published_at = coalesce(published_at, now()) where id = p_project;
  else
    update public.dev_projects set is_public = false where id = p_project;
  end if;
  return s;
end $$;

revoke execute on function public.dev_public_projects() from public;
revoke execute on function public.dev_public_project(text) from public;
revoke execute on function public.dev_public_inquiry(uuid, text, text, text, text, text, uuid, text, text) from public;
revoke execute on function public.dev_publish(uuid, text, boolean) from public, anon;
grant execute on function public.dev_public_projects() to anon, authenticated;
grant execute on function public.dev_public_project(text) to anon, authenticated;
grant execute on function public.dev_public_inquiry(uuid, text, text, text, text, text, uuid, text, text) to anon, authenticated;
grant execute on function public.dev_publish(uuid, text, boolean) to authenticated;
grant execute on function public.dev_photo_url(text) to anon, authenticated;
