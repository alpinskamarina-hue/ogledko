-- Блок «С какво помагаме» на страницата на агенцията: до 9 плочки от базата (assets/og-svc.js)
-- със собствен текст или изцяло свои услуги с икона от набора.
-- svc: [{k, i?, t?, d?, tr?:{src, bg:[t,d], ru:[t,d], en:[t,d]}}]; k = ключ от базата или own-xxxx.
-- Старото поле services (само ключове от базата) се пази в синхрон за съвместимост.

alter table public.agencies
  add column if not exists svc jsonb check (svc is null or (jsonb_typeof(svc) = 'array' and jsonb_array_length(svc) <= 9 and length(svc::text) <= 24000));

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
  if p ? 'svc' then
    if jsonb_typeof(p->'svc') <> 'array' or jsonb_array_length(p->'svc') > 9 then raise exception 'svc: up to 9 tiles'; end if;
    if exists (select 1 from jsonb_array_elements(p->'svc') e where jsonb_typeof(e) <> 'object'
        or coalesce(e->>'k', '') !~ '^(own-[a-z0-9]{4,16}|[a-z]{2,12})$'
        or length(coalesce(e->>'i', '')) > 20 or length(coalesce(e->>'t', '')) > 40 or length(coalesce(e->>'d', '')) > 160
        or length(coalesce(e->'tr', 'null'::jsonb)::text) > 2000) then raise exception 'svc: bad tile'; end if;
    update public.agencies set svc = p->'svc',
      services = coalesce(array(select e->>'k' from jsonb_array_elements(p->'svc') e where e->>'k' !~ '^own-'), '{}') where id = aid;
  end if;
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

select count(*) as agencies, count(svc) as with_svc from public.agencies;
