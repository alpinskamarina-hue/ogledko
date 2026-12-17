-- Отзиви от Google на страницата на агенцията ogledko.app/a/<slug>/.
-- Собственикът (мениджърът или агент с право «page») поставя връзка към Google картата на агенцията,
-- функцията telegram (action gplace_find) намира мястото и тук се пази само place_id (Google разрешава да се пази без срок),
-- името и връзката. Рейтингът и отзивите не се пазят: страницата ги иска от Google при отваряне (act page_greviews).
-- g_api_usage: брояч на заявките към Places API по месеци, за да не минем безплатните 1000 на месец.

alter table public.agencies
  add column if not exists g_url text check (length(g_url) <= 600),
  add column if not exists g_place text check (g_place ~ '^[A-Za-z0-9_-]{10,255}$'),
  add column if not exists g_name text check (length(g_name) <= 200),
  add column if not exists show_greviews boolean not null default true;

create table if not exists public.g_api_usage (
  month text not null,             -- 2026-12
  sku text not null,               -- details_reviews, find
  n int not null default 0,
  primary key (month, sku)
);
alter table public.g_api_usage enable row level security;
revoke all on public.g_api_usage from anon, authenticated;

-- +1 к брояча, ако още сме под тавана за месеца. true = може да се пита Google.
create or replace function public.g_api_hit(p_sku text, p_cap int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare m text := to_char(now() at time zone 'Europe/Sofia', 'YYYY-MM'); c int;
begin
  insert into public.g_api_usage(month, sku, n) values (m, p_sku, 1)
    on conflict (month, sku) do update set n = public.g_api_usage.n + 1 where public.g_api_usage.n < p_cap
    returning n into c;
  return c is not null;
end $$;
revoke all on function public.g_api_hit(text, int) from public, anon, authenticated;
grant execute on function public.g_api_hit(text, int) to service_role;

create or replace function public.agency_page_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid; a public.agencies; t text;
  tx text[] := array['slogan','about','city','areas','firm','member','addr','hours','phone','email','wa','viber','tg','fb','ig','web','logo_path','cover_path','g_url','g_place','g_name'];
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and (role in ('owner','manager') or 'page' = any(perms));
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
  foreach t in array array['show_sold','show_prices','show_reviews','show_greviews','indexable'] loop
    if p ? t then execute format('update public.agencies set %I = $1 where id = $2', t) using (p->>t)::boolean, aid; end if;
  end loop;
  if p ? 'g_place' and nullif(trim(p->>'g_place'), '') is null then update public.agencies set g_url = null, g_name = null where id = aid; end if;
  if p ? 'lead_mode' then update public.agencies set lead_mode = p->>'lead_mode' where id = aid; end if;
  if p ? 'published' then
    update public.agencies set published = (p->>'published')::boolean,
      published_at = case when (p->>'published')::boolean then coalesce(published_at, now()) else published_at end where id = aid;
  end if;
  return public.agency_page_get();
end $$;

select count(*) as agencies, count(g_place) as with_google from public.agencies;
