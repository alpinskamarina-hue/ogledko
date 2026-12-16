-- Страница на агенцията ogledko.app/a/<slug>/ и по-богата страница на брокера /b/<ник>/.
-- 1) Полета на страницата в agencies (попълва собственикът или мениджърът, през agency_page_save).
-- 2) profiles.since_year: от коя година брокерът работи в имотите («9 години»).
-- 3) reviews: отзиви само от клиенти със сделка: брокерът натиска «Поискай отзив» в сделката,
--    клиентът отваря ogledko.app/otziv/<token>/ и оставя оценка. Публикуват се сами, брокерът може да скрие.
-- 4) page_views: отваряния на страниците (за брояча в кабинета).
-- 5) conversations.agency_id: чат от страницата на агенцията; секретарят вижда имотите на цялата агенция.

alter table public.agencies
  add column if not exists slug text unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  add column if not exists logo_path text check (length(logo_path) <= 300),
  add column if not exists cover_path text check (length(cover_path) <= 300),
  add column if not exists since_year int check (since_year between 1950 and 2100),
  add column if not exists deals_before int check (deals_before between 0 and 100000),
  add column if not exists slogan text check (length(slogan) <= 120),
  add column if not exists about text check (length(about) <= 1500),
  add column if not exists about_tr jsonb,
  add column if not exists city text check (length(city) <= 80),
  add column if not exists areas text check (length(areas) <= 160),
  add column if not exists firm text check (length(firm) <= 120),
  add column if not exists eik text check (eik ~ '^[0-9]{9}([0-9]{4})?$'),
  add column if not exists eik_ok boolean not null default false,
  add column if not exists member text check (length(member) <= 120),
  add column if not exists services text[] not null default '{}',
  add column if not exists langs text[] not null default '{}',
  add column if not exists addr text check (length(addr) <= 200),
  add column if not exists hours text check (length(hours) <= 160),
  add column if not exists phone text check (length(phone) <= 40),
  add column if not exists email text check (length(email) <= 120),
  add column if not exists wa text check (length(wa) <= 40),
  add column if not exists viber text check (length(viber) <= 40),
  add column if not exists tg text check (length(tg) <= 60),
  add column if not exists fb text check (length(fb) <= 200),
  add column if not exists ig text check (length(ig) <= 200),
  add column if not exists web text check (length(web) <= 200),
  add column if not exists show_sold boolean not null default true,
  add column if not exists show_prices boolean not null default false,
  add column if not exists show_reviews boolean not null default true,
  add column if not exists indexable boolean not null default true,
  add column if not exists lead_mode text not null default 'lead' check (lead_mode in ('lead','round','smart')),
  add column if not exists lead_rr int not null default 0,
  add column if not exists published boolean not null default false,
  add column if not exists published_at timestamptz;

alter table public.profiles add column if not exists since_year int check (since_year between 1950 and 2100);

alter table public.conversations add column if not exists agency_id uuid references public.agencies(id) on delete set null;

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16),
  broker_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  deal_id uuid references public.deals(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  what text check (length(what) <= 120),          -- «Купиха 2-стаен, Чайка»
  name text check (length(name) <= 80),
  rating smallint check (rating between 1 and 5),
  text text check (length(text) <= 1500),
  lang text check (lang in ('bg','ru','en')),
  status text not null default 'asked' check (status in ('asked','pub','hidden')),
  created_at timestamptz not null default now(),
  answered_at timestamptz
);
create index if not exists reviews_broker_idx on public.reviews(broker_id, status, answered_at desc);
alter table public.reviews enable row level security;
revoke all on public.reviews from anon;
drop policy if exists "own reviews read" on public.reviews;
create policy "own reviews read" on public.reviews for select to authenticated using (public.can_manage(broker_id));
drop policy if exists "own reviews ask" on public.reviews;
create policy "own reviews ask" on public.reviews for insert to authenticated
  with check (broker_id = (select auth.uid()) and status = 'asked' and rating is null
    and (deal_id is null or exists (select 1 from public.deals d where d.id = deal_id and d.owner_id = (select auth.uid()))));
drop policy if exists "own reviews hide" on public.reviews;
create policy "own reviews hide" on public.reviews for update to authenticated
  using (public.can_manage(broker_id)) with check (public.can_manage(broker_id) and status in ('pub','hidden','asked'));
drop policy if exists "own reviews delete" on public.reviews;
create policy "own reviews delete" on public.reviews for delete to authenticated using (broker_id = (select auth.uid()) and status = 'asked');
-- клиентът пише само през функцията (service role); брокерът може само да скрие/покаже готов отзив
create or replace function public.reviews_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    if new.rating is distinct from old.rating or new.text is distinct from old.text or new.name is distinct from old.name
       or new.broker_id <> old.broker_id or new.token <> old.token or (old.status = 'asked' and new.status <> 'asked') then
      raise exception 'only show or hide';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists reviews_guard on public.reviews;
create trigger reviews_guard before update on public.reviews for each row execute function public.reviews_guard();

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('a','b')),
  ref uuid not null,             -- agencies.id или profiles.id
  v text,
  lang text,
  at timestamptz not null default now()
);
create index if not exists page_views_ref_idx on public.page_views(ref, at desc);
alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;

-- Броячи за кабинета: моята страница и (за ръководителя) страницата на агенцията, последните 30 дни.
create or replace function public.page_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare aid uuid; r text; since timestamptz := now() - interval '30 days'; res jsonb;
begin
  select agency_id, role into aid, r from public.agency_members where user_id = auth.uid();
  res := jsonb_build_object('b', jsonb_build_object(
    'views', (select count(*) from public.page_views where kind = 'b' and ref = auth.uid() and at >= since),
    'leads', (select count(*) from public.clients where owner_id = auth.uid() and source = 'Страница' and created_at >= since),
    'reviews', (select count(*) from public.reviews where broker_id = auth.uid() and status = 'pub')));
  if aid is not null and r in ('owner','manager') then
    res := res || jsonb_build_object('a', jsonb_build_object(
      'views', (select count(*) from public.page_views where kind = 'a' and ref = aid and at >= since),
      'leads', (select count(*) from public.clients c join public.agency_members m on m.user_id = c.owner_id
                 where m.agency_id = aid and c.source = 'Страница на агенцията' and c.created_at >= since),
      'showings', (select count(*) from public.showings s join public.agency_members m on m.user_id = s.owner_id
                 join public.clients c on c.id = s.client_id
                 where m.agency_id = aid and c.source in ('Страница на агенцията','Страница') and s.created_at >= since),
      'reviews', (select count(*) from public.reviews v join public.agency_members m on m.user_id = v.broker_id where m.agency_id = aid and v.status = 'pub'),
      'no_photo', (select count(*) from public.agency_members m join public.profiles p on p.id = m.user_id where m.agency_id = aid and p.photo_path is null)));
  end if;
  return res;
end $$;

-- Данните на страницата за редактора (собственик и мениджър).
create or replace function public.agency_page_get() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare aid uuid; a public.agencies;
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and role in ('owner','manager');
  if aid is null then return null; end if;
  select * into a from public.agencies where id = aid;
  return to_jsonb(a) - 'invite_code' - 'created_by' - 'lead_rr';
end $$;

create or replace function public.agency_slug_free(p_slug text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'
    and p_slug not in ('admin','app','api','pro','owner','build','ogledko','demo','login','new','edit','test')
    and not exists (select 1 from public.agencies a where a.slug = p_slug
      and a.id is distinct from (select agency_id from public.agency_members where user_id = auth.uid()));
$$;

-- Запис на страницата. Само полетата от списъка; eik_ok се маха, щом ЕИК се промени (проверява админ).
create or replace function public.agency_page_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid; a public.agencies; t text;
  tx text[] := array['slogan','about','city','areas','firm','member','addr','hours','phone','email','wa','viber','tg','fb','ig','web','logo_path','cover_path'];
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and role in ('owner','manager');
  if aid is null then raise exception 'not allowed'; end if;
  select * into a from public.agencies where id = aid;
  if p ? 'slug' then
    if not public.agency_slug_free(p->>'slug') then raise exception 'slug taken'; end if;
    update public.agencies set slug = p->>'slug' where id = aid;
  end if;
  foreach t in array tx loop
    if p ? t then execute format('update public.agencies set %I = nullif(trim($1), %L) where id = $2', t, '') using p->>t, aid; end if;
  end loop;
  if p ? 'about' and (p->>'about') is distinct from a.about then update public.agencies set about_tr = null where id = aid; end if;
  if p ? 'about_tr' then update public.agencies set about_tr = p->'about_tr' where id = aid; end if;
  if p ? 'eik' then
    update public.agencies set eik = nullif(regexp_replace(p->>'eik', '\D', '', 'g'), ''),
      eik_ok = case when nullif(regexp_replace(p->>'eik', '\D', '', 'g'), '') is not distinct from a.eik then a.eik_ok else false end where id = aid;
  end if;
  if p ? 'since_year' then update public.agencies set since_year = nullif(p->>'since_year', '')::int where id = aid; end if;
  if p ? 'deals_before' then update public.agencies set deals_before = nullif(p->>'deals_before', '')::int where id = aid; end if;
  if p ? 'services' then update public.agencies set services = coalesce(array(select jsonb_array_elements_text(p->'services')), '{}') where id = aid; end if;
  if p ? 'langs' then update public.agencies set langs = coalesce(array(select jsonb_array_elements_text(p->'langs')), '{}') where id = aid; end if;
  foreach t in array array['show_sold','show_prices','show_reviews','indexable'] loop
    if p ? t then execute format('update public.agencies set %I = $1 where id = $2', t) using (p->>t)::boolean, aid; end if;
  end loop;
  if p ? 'lead_mode' then update public.agencies set lead_mode = p->>'lead_mode' where id = aid; end if;
  if p ? 'published' then
    update public.agencies set published = (p->>'published')::boolean,
      published_at = case when (p->>'published')::boolean then coalesce(published_at, now()) else published_at end where id = aid;
  end if;
  return public.agency_page_get();
end $$;

revoke all on function public.page_stats(), public.agency_page_get(), public.agency_slug_free(text), public.agency_page_save(jsonb) from public, anon;
grant execute on function public.page_stats(), public.agency_page_get(), public.agency_slug_free(text), public.agency_page_save(jsonb) to authenticated;

select count(*) as agencies, count(slug) as with_page from public.agencies;
